// Singleton io instance — set once in initSocket(), used anywhere via getIO().
// Cho phép mọi feature emit real-time (vd io.to(`user:${id}`).emit(...)) mà không
// cần biết Socket.io được khởi tạo ở đâu. Đặt trong core/ vì là infrastructure.
let _io = null;

export function setIO(io) {
  _io = io;
}

export function getIO() {
  return _io;
}
