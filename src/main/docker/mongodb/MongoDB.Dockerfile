FROM mongo:8.3.17
ADD mongodb/scripts/init_replicaset.js init_replicaset.js
