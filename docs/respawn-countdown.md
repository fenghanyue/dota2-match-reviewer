# 复活倒计时

录像中的玩家资源（`CDOTA_PlayerResource.m_vecPlayerTeamData.<slot>`）提供对双方公开的 `m_iRespawnSeconds`。复盘只显示录像中确实写入的整数，不按英雄等级、死亡时长或未来的复活时点倒推。该数据与英雄位置、装备和视野状态分开处理。买活时，同一份玩家资源中的 `m_flLastBuybackTime` 可立即结束先前倒计时。

兼容的可选字段 `respawnEvents` 存储变化记录 `[tick, 游戏秒, 玩家槽位, 已记录秒数]`，买活结束的记录可附加 `"buyback"`。旧 JSON 不带此字段也能打开；若能看到该英雄已阵亡，就显示「阵亡」而不填秒数。停止播放、拖动或逐帧选择时，从该时间点读已经发生的变化，不读取下一帧。英雄没有露头时仍适用原有视野限制。

验证：运行 `node scripts/test-respawn.cjs` 测试回退与倒计时读取。用 `parser/export-replay.sh` 重新导出样例可取得计时数据；之前导入的旧 JSON 需重新解析原录像才能看到读秒。
