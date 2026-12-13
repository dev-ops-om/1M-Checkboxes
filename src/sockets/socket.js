
import { Server } from 'socket.io';
import { publisher, subscriber } from '../common/config/redis.js';
import { verifySessionToken } from '../modules/auth/auth.service.js';
import { setCheckboxState } from '../modules/checkbox/checkbox.service.js';
import { checkSocketToggleLimit } from '../common/services/rateLimit/rateLimit.service.js';
import cookie from 'cookie';

const CHANNEL = 'pubsub:checkbox:change';
const SESSION_COOKIE = 'cb_session';


export async function initSocket(httpServer) {
    const io=new Server(httpServer);
    await subscriber.subscribe(CHANNEL);
    subscriber.on('message',(channel,message)=>{
        if(channel!==CHANNEL) return;

        try{
            const payload=JSON.parse(message);
            io.emit('server:checkbox:change', payload);
        }
        catch(error){
 console.error('[PubSub] Failed to parse message:', err.message);
        }
    });


  io.use((socket, next) => {
   const cookies = cookie.parse(socket.handshake.headers.cookie || '');
    const token = cookies[SESSION_COOKIE];
    const user = verifySessionToken(token);
    socket.data.user = user; 
    socket.data.ip =
      socket.handshake.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
      socket.handshake.address ||
      'unknown';
    next();
  });

  io.on('connection', (socket) => {
    const userLabel = socket.data.user ? socket.data.user.name : 'Guest (read-only)';
    console.log(`[Socket] Connected: ${socket.id} (${userLabel})`);
    // Broadcast updated online count
    io.emit('server:online', { count: io.engine.clientsCount });

    socket.on('client:checkbox:change', async (data) => {
      try {
        if (!socket.data.user) {
          socket.emit('server:error', {
            code: 'UNAUTHORIZED',
            error: 'Please login with DEV-OPS Auth to toggle checkboxes.',
          });
          return;
        }

          const limitResult = await checkSocketToggleLimit({
          userId: socket.data.user.id,
          ip: socket.data.ip,
        });


   if (!limitResult.allowed) {
          socket.emit('server:error', {
            code: 'RATE_LIMIT',
            error: `Too many clicks! Wait ${limitResult.retryAfterSeconds}s.`,
            retryAfterSeconds: limitResult.retryAfterSeconds,
          });
          return;
        }
   const updated = await setCheckboxState(data?.index, data?.checked);
 await publisher.publish(
          CHANNEL,
          JSON.stringify({
            index: updated.index,
            checked: updated.checked,
            updatedBy: socket.data.user.name,
          })
        );
      } catch (err) {
        socket.emit('server:error', {
          code: 'BAD_REQUEST',
          error: err.message || 'Failed to update checkbox',
        });
      }
    });

 socket.on('disconnect', (reason) => {
      console.log(`[Socket] Disconnected: ${socket.id} (${reason})`);
      io.emit('server:online', { count: io.engine.clientsCount });
    });
  });
  return io;
}