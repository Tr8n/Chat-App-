const redisClient = require('../client/client');
const crypto = require('crypto');

function hashMessage(message) {
    return crypto.createHash('sha256').update(message).digest('hex');
}

async function cacheMessage(userId, message) {
    const hash = hashMessage(message);
    // Store message hash in a Redis list for the user
    await redisClient.lpush(`user:${userId}:messages`, hash);
    // Set expiry for the hash key (decay window of 2 minutes)
    await redisClient.expire(`user:${userId}:messages`, 120);
    // Store the actual message with the hash as key
    await redisClient.setex(`msg:${hash}`, 120, message);
    return hash;
}

async function getUserHashes(userId) {
    return await redisClient.lrange(`user:${userId}:messages`, 0, -1);
}

async function getMessageByHash(hash) {
    return await redisClient.get(`msg:${hash}`);
}

module.exports = { cacheMessage, getUserHashes, getMessageByHash, hashMessage };