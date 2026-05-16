import paramiko
import re
from typing import List, Tuple, Optional
from ..schemas.ip_management import IPRule, IPRuleResponse, FirewallStatus, SSHLogEntry

class FirewallService:
    
    def detect_firewall_type(self, ssh_client: paramiko.SSHClient) -> str:
        try:
            stdin, stdout, stderr = ssh_client.exec_command("which ufw", timeout=5)
            if stdout.read().decode().strip():
                return "ufw"
            
            stdin, stdout, stderr = ssh_client.exec_command("systemctl is-active firewalld", timeout=5)
            if stdout.read().decode().strip() == "active":
                return "firewalld"
            
            stdin, stdout, stderr = ssh_client.exec_command("iptables -L", timeout=5)
            if stdout.read().decode().strip():
                return "iptables"
            
            return "unknown"
        except Exception:
            return "unknown"
    
    def execute_command(self, ssh_client: paramiko.SSHClient, command: str, use_sudo: bool = True) -> Tuple[bool, str]:
        try:
            full_command = f"sudo {command}" if use_sudo else command
            stdin, stdout, stderr = ssh_client.exec_command(full_command, timeout=10)
            
            output = stdout.read().decode()
            error = stderr.read().decode()
            
            exit_status = stdout.channel.recv_exit_status()
            
            if exit_status != 0:
                return False, error if error else f"Command failed with exit status {exit_status}"
            
            return True, output
        except Exception as e:
            return False, str(e)
    
    def get_firewall_status(self, ssh_client: paramiko.SSHClient) -> FirewallStatus:
        firewall_type = self.detect_firewall_type(ssh_client)
        
        if firewall_type == "ufw":
            return self._get_ufw_status(ssh_client)
        elif firewall_type == "firewalld":
            return self._get_firewalld_status(ssh_client)
        elif firewall_type == "iptables":
            return self._get_iptables_status(ssh_client)
        
        return FirewallStatus(
            firewall_type="unknown",
            is_active=False,
            ssh_port=22,
            total_rules=0,
            rules=[]
        )
    
    def _get_ufw_status(self, ssh_client: paramiko.SSHClient) -> FirewallStatus:
        success, output = self.execute_command(ssh_client, "ufw status numbered")
        
        if not success:
            return FirewallStatus(
                firewall_type="ufw",
                is_active=False,
                ssh_port=22,
                total_rules=0,
                rules=[]
            )
        
        is_active = "Status: active" in output
        rules = []
        
        lines = output.split('\n')
        for line in lines:
            if '[' in line and '22' in line:
                parts = line.strip().split()
                if len(parts) >= 3:
                    action = "allow" if "ALLOW" in line else "deny"
                    ip_match = re.search(r'from\s+(\d+\.\d+\.\d+\.\d+(?:/\d+)?)', line)
                    ip_address = ip_match.group(1) if ip_match else "any"
                    
                    rules.append(IPRuleResponse(
                        ip_address=ip_address,
                        action=action,
                        port=22,
                        protocol="tcp",
                        comment=None
                    ))
        
        return FirewallStatus(
            firewall_type="ufw",
            is_active=is_active,
            ssh_port=22,
            total_rules=len(rules),
            rules=rules
        )
    
    def _get_iptables_status(self, ssh_client: paramiko.SSHClient) -> FirewallStatus:
        success, output = self.execute_command(ssh_client, "iptables -L INPUT -n --line-numbers")
        
        if not success:
            return FirewallStatus(
                firewall_type="iptables",
                is_active=False,
                ssh_port=22,
                total_rules=0,
                rules=[]
            )
        
        rules = []
        lines = output.split('\n')
        
        for line in lines:
            if 'dpt:22' in line or 'ssh' in line.lower():
                parts = line.strip().split()
                if len(parts) >= 8:
                    action = parts[2].upper()
                    ip_match = re.search(r'(\d+\.\d+\.\d+\.\d+(?:/\d+)?)', parts[3])
                    ip_address = ip_match.group(1) if ip_match else "0.0.0.0/0"
                    
                    rules.append(IPRuleResponse(
                        ip_address=ip_address,
                        action="allow" if action == "ACCEPT" else "deny",
                        port=22,
                        protocol=parts[1],
                        comment=None
                    ))
        
        return FirewallStatus(
            firewall_type="iptables",
            is_active=True,
            ssh_port=22,
            total_rules=len(rules),
            rules=rules
        )
    
    def _get_firewalld_status(self, ssh_client: paramiko.SSHClient) -> FirewallStatus:
        success, output = self.execute_command(ssh_client, "firewall-cmd --list-all")
        
        if not success:
            return FirewallStatus(
                firewall_type="firewalld",
                is_active=False,
                ssh_port=22,
                total_rules=0,
                rules=[]
            )
        
        rules = []
        lines = output.split('\n')
        
        for line in lines:
            if 'ssh' in line.lower() or '22' in line:
                if 'source' in line:
                    ip_match = re.search(r'address="(\d+\.\d+\.\d+\.\d+(?:/\d+)?)"', line)
                    if ip_match:
                        action = "allow" if 'accept' in line else "deny"
                        rules.append(IPRuleResponse(
                            ip_address=ip_match.group(1),
                            action=action,
                            port=22,
                            protocol="tcp",
                            comment=None
                        ))
        
        return FirewallStatus(
            firewall_type="firewalld",
            is_active=True,
            ssh_port=22,
            total_rules=len(rules),
            rules=rules
        )
    
    def add_ip_rule(self, ssh_client: paramiko.SSHClient, rule: IPRule) -> Tuple[bool, str]:
        firewall_type = self.detect_firewall_type(ssh_client)
        
        if firewall_type == "ufw":
            command = f"ufw {rule.action} from {rule.ip_address} to any port {rule.port} proto {rule.protocol}"
            if rule.comment:
                command += f" comment '{rule.comment}'"
        elif firewall_type == "iptables":
            action_flag = "ACCEPT" if rule.action == "allow" else "DROP"
            command = f"iptables -A INPUT -p {rule.protocol} --dport {rule.port} -s {rule.ip_address} -j {action_flag}"
        elif firewall_type == "firewalld":
            action = "accept" if rule.action == "allow" else "reject"
            command = f"firewall-cmd --permanent --add-rich-rule='rule family=\"ipv4\" source address=\"{rule.ip_address}\" port port=\"{rule.port}\" protocol=\"{rule.protocol}\" {action}'"
            success, output = self.execute_command(ssh_client, command)
            if success:
                self.execute_command(ssh_client, "firewall-cmd --reload")
            return success, output
        else:
            return False, "Unsupported firewall type"
        
        return self.execute_command(ssh_client, command)
    
    def remove_ip_rule(self, ssh_client: paramiko.SSHClient, rule: IPRule) -> Tuple[bool, str]:
        firewall_type = self.detect_firewall_type(ssh_client)
        
        if firewall_type == "ufw":
            command = f"ufw delete {rule.action} from {rule.ip_address} to any port {rule.port} proto {rule.protocol}"
        elif firewall_type == "iptables":
            action_flag = "ACCEPT" if rule.action == "allow" else "DROP"
            command = f"iptables -D INPUT -p {rule.protocol} --dport {rule.port} -s {rule.ip_address} -j {action_flag}"
        elif firewall_type == "firewalld":
            action = "accept" if rule.action == "allow" else "reject"
            command = f"firewall-cmd --permanent --remove-rich-rule='rule family=\"ipv4\" source address=\"{rule.ip_address}\" port port=\"{rule.port}\" protocol=\"{rule.protocol}\" {action}'"
            success, output = self.execute_command(ssh_client, command)
            if success:
                self.execute_command(ssh_client, "firewall-cmd --reload")
            return success, output
        else:
            return False, "Unsupported firewall type"
        
        return self.execute_command(ssh_client, command)
    
    def get_ssh_logs(self, ssh_client: paramiko.SSHClient, lines: int = 100) -> List[SSHLogEntry]:
        commands = [
            f"grep 'sshd' /var/log/auth.log | tail -{lines}",
            f"journalctl -u sshd | tail -{lines}",
            f"grep 'sshd' /var/log/secure | tail -{lines}"
        ]
        
        output = ""
        for command in commands:
            success, result = self.execute_command(ssh_client, command)
            if success and result.strip():
                output = result
                break
        
        logs = []
        if output:
            for line in output.split('\n'):
                ip_match = re.search(r'from\s+(\d+\.\d+\.\d+\.\d+)', line)
                status = "failed" if "Failed" in line or "failure" in line.lower() else "success" if "Accepted" in line else "unknown"
                user_match = re.search(r'for\s+(?:user\s+)?(\w+)', line)
                
                if ip_match:
                    time_match = re.search(r'(\w+\s+\d+\s+\d+:\d+:\d+)', line)
                    attempt_time = time_match.group(1) if time_match else ""
                    
                    logs.append(SSHLogEntry(
                        ip_address=ip_match.group(1),
                        attempt_time=attempt_time,
                        status=status,
                        user=user_match.group(1) if user_match else None
                    ))
        
        return logs
    
    def block_all_ssh_except_whitelist(self, ssh_client: paramiko.SSHClient, whitelist_ips: List[str]) -> Tuple[bool, str]:
        firewall_type = self.detect_firewall_type(ssh_client)
        
        messages = []
        
        for ip in whitelist_ips:
            rule = IPRule(ip_address=ip, action="allow", port=22)
            success, msg = self.add_ip_rule(ssh_client, rule)
            messages.append(f"Allow {ip}: {msg}")
        
        if firewall_type == "ufw":
            success, msg = self.execute_command(ssh_client, "ufw deny 22")
            messages.append(f"Deny all SSH: {msg}")
        elif firewall_type == "iptables":
            success, msg = self.execute_command(ssh_client, "iptables -A INPUT -p tcp --dport 22 -j DROP")
            messages.append(f"Deny all SSH: {msg}")
        elif firewall_type == "firewalld":
            success, msg = self.execute_command(ssh_client, "firewall-cmd --permanent --remove-service=ssh")
            if success:
                self.execute_command(ssh_client, "firewall-cmd --reload")
            messages.append(f"Remove SSH service: {msg}")
        
        return True, "\n".join(messages)

firewall_service = FirewallService()