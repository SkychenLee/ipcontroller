from pydantic import BaseModel, Field
from typing import Optional, List

class IPRule(BaseModel):
    ip_address: str = Field(..., description="IP地址或CIDR范围")
    action: str = Field(..., pattern="^(allow|deny)$", description="allow允许，deny拒绝")
    port: Optional[int] = Field(22, ge=1, le=65535, description="端口，默认22")
    protocol: Optional[str] = Field("tcp", pattern="^(tcp|udp)$", description="协议，默认tcp")
    comment: Optional[str] = Field(None, description="规则备注")

class IPRuleResponse(BaseModel):
    ip_address: str
    action: str
    port: int
    protocol: str
    comment: Optional[str]

class FirewallStatus(BaseModel):
    firewall_type: str
    is_active: bool
    ssh_port: int
    total_rules: int
    rules: List[IPRuleResponse]

class SSHLogEntry(BaseModel):
    ip_address: str
    attempt_time: str
    status: str
    user: Optional[str]

class SSHLogsResponse(BaseModel):
    logs: List[SSHLogEntry]
    total_attempts: int
    failed_attempts: int
    successful_attempts: int

class BulkIPRequest(BaseModel):
    connection_id: int
    ip_addresses: List[str] = Field(..., description="IP地址列表")
    action: str = Field(..., pattern="^(allow|deny)$", description="allow或deny")

class AutoBlockConfig(BaseModel):
    enabled: bool = False
    max_attempts: int = Field(5, ge=1, le=100, description="最大失败次数")
    block_duration: int = Field(3600, ge=60, le=86400, description="封禁时长（秒）")