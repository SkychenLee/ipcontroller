from pydantic import BaseModel, Field
from typing import List, Optional

class WhitelistIP(BaseModel):
    ip_address: str = Field(..., description="IP地址或CIDR范围")
    comment: Optional[str] = Field(None, description="备注说明")

class WhitelistCreate(BaseModel):
    connection_ids: List[int] = Field(..., description="要应用的服务器ID列表")
    ip_addresses: List[str] = Field(..., description="白名单IP地址列表")
    comment: Optional[str] = Field(None, description="批量备注")

class WhitelistRemove(BaseModel):
    connection_ids: List[int] = Field(..., description="要移除的服务器ID列表")
    ip_addresses: List[str] = Field(..., description="要移除的IP地址列表")

class ServerWhitelistStatus(BaseModel):
    connection_id: int
    connection_name: str
    host: str
    firewall_type: str
    is_active: bool
    whitelist_count: int
    whitelist_ips: List[str]

class WhitelistBatchResult(BaseModel):
    total_servers: int
    successful_servers: int
    failed_servers: int
    total_ips: int
    successful_ips: int
    failed_ips: int
    results: List[dict]