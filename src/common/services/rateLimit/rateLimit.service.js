import { redis } from "../../config/redis.js";


export async function checkRateLimit(key,maxRequests,windowSeconds) {
const count =await redis.incr(key);
let ttl=await redis.ttl(key);

if(count===1 || ttl===-1){
    await redis.expire(key,windowSeconds);
    ttl=windowSeconds;
}
const allowed=count<=maxRequests;
const remaining=Math.max(0,maxRequests-count);

return{
    allowed,
    limit:maxRequests,
    remaining,
     retryAfterSeconds: allowed ? 0 : Math.max(1, ttl),
};

}

export async function checkSocketToggleLimit({userId,ip}) {
    const userCheck = await checkRateLimit(`rl:ws:user:${userId}`, 10, 5);

    if(!userCheck.allowed){
        return userCheck;
    }

    const ipCheck = await checkRateLimit(`rl:ws:ip:${ip}`, 20, 5);
  return ipCheck;

}