FROM mongo:9.0.8
ADD mongodb/scripts/init_replicaset.js init_replicaset.js
