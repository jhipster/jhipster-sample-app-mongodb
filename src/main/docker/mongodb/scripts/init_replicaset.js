const status = rs.status();
if (status.errmsg === 'no replset config has been received') {
  rs.initiate();
}
for (let i = 1; i <= param; i++) {
  if (i !== 1) rs.add(`jhipstermongodbsampleapplication-mongodb-node-${i}:27018`);
}
const cfg = rs.conf();
cfg.members[0].host = 'jhipstermongodbsampleapplication-mongodb-node-1:27018';
rs.reconfig(cfg);
