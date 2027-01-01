const Notification = require("../models/Notification");

let ioInstance = null;

const setSocketIO = (io) => {
  ioInstance = io;
};

const getSocketIO = () => ioInstance;

const createNotification = async ({
  recipient,
  actor = null,
  type,
  title,
  message,
  link = "",
  metadata = {},
}) => {
  try {
    if (!recipient) return null;
    // Do not notify users about their own actions
    if (actor && String(recipient) === String(actor)) return null;

    const notification = await Notification.create({
      recipient,
      actor,
      type,
      title,
      message,
      link,
      metadata,
    });

    const populated = await Notification.findById(notification._id).populate(
      "actor",
      "username fullName avatar"
    );

    if (ioInstance) {
      ioInstance.to(`user:${String(recipient)}`).emit("notification:new", populated);
      const unreadCount = await Notification.countDocuments({
        recipient,
        isRead: false,
      });
      ioInstance.to(`user:${String(recipient)}`).emit("notification:unreadCount", {
        count: unreadCount,
      });
    }

    return populated;
  } catch (error) {
    console.error("Failed to create notification:", error.message);
    return null;
  }
};

module.exports = { setSocketIO, getSocketIO, createNotification };

