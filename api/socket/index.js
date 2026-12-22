const activeConnections = new Map();

function setupSocket(io) {
  io.on('connection', socket => {
    console.log('Client connected:', socket.id);

    socket.on('subscribe-invoice', invoiceId => {
      console.log(`Client ${socket.id} subscribed to invoice ${invoiceId}`);

      if (!activeConnections.has(invoiceId)) {
        activeConnections.set(invoiceId, new Set());
      }
      activeConnections.get(invoiceId).add(socket);

      socket.on('disconnect', () => {
        const connections = activeConnections.get(invoiceId);
        if (connections) {
          connections.delete(socket);
          if (connections.size === 0) {
            activeConnections.delete(invoiceId);
          }
        }
      });
    });
  });
}

function notifyInvoiceUpdate(invoiceId, data) {
  const connections = activeConnections.get(invoiceId);
  if (connections) {
    connections.forEach(socket => {
      socket.emit('invoice-update', data);
    });
  }
}

function notifyPaymentSuccess(invoiceId, data) {
  const connections = activeConnections.get(invoiceId);
  if (connections) {
    console.log(`Notifying ${connections.size} client(s) about payment success for invoice ${invoiceId}`);
    connections.forEach(socket => {
      socket.emit('payment-success', data);
    });
  } else {
    console.log(`No active connections for invoice ${invoiceId}`);
  }
}

module.exports = {
  setupSocket,
  notifyInvoiceUpdate,
  notifyPaymentSuccess,
  activeConnections,
};
