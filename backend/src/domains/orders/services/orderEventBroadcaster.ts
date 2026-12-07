import { logger } from '../../../utils/logger';
import { Server } from "socket.io";
import { OrderEvent } from "../../../models/OrderEvent";
import { Order } from "../../../models/Order";
import { OrderStatus } from "../enums/OrderStatus";
import { DeliverySocketEmitter } from "../../delivery/services/deliverySocketEmitter";

/**
 * OrderEventBroadcaster
 * 
 * Broadcasts ORDER_STATUS_CHANGED events to appropriate Socket.IO rooms
 * based on actor roles and order ownership.
 * 
 * Room Strategy:
 * - `admin_room`: All admins receive all order updates
 * - `order_${orderId}`: Customer who owns the order
 * - `delivery_${deliveryBoyId}`: Assigned delivery partner
 */
export class OrderEventBroadcaster {
  private io: Server;

  constructor(io: Server) {
    this.io = io;
  }

  /**
   * Broadcast ORDER_STATUS_CHANGED event to all relevant parties
   */
  async broadcastOrderStatusChanged(params: {
    orderId: string;
    from: OrderStatus;
    to: OrderStatus;
    actorRole: "CUSTOMER" | "DELIVERY_PARTNER" | "ADMIN";
    actorId: string;
    timestamp: Date;
  }) {
    const { orderId, from, to, actorRole, actorId, timestamp } = params;

    try {
      // Fetch order to get customer and delivery partner info
      const order = await Order.findById(orderId).lean();

      if (!order) {
        logger.error(`[OrderEventBroadcaster] Order ${orderId} not found`);
        return;
      }

      // The order state is already persisted when this outbox event is
      // published. Use the event's `to` value explicitly so a delayed event
      // cannot accidentally emit a later order state. DeliverySocketEmitter is
      // the shared contract for versioning, allowedActions, and all rooms.
      const eventOrder = {
        ...order,
        _id: order._id ?? orderId,
        orderStatus: to,
      };
      const emitter = new DeliverySocketEmitter(this.io);
      await emitter.emitStatusChanged({
        order: eventOrder,
        previousStatus: from,
        options: {
          codCollected: Boolean((order as any).codCollected),
          isNext: true,
          riderHasLocation: false,
        },
      });

      logger.info(`✅ [OrderEventBroadcaster] Broadcasted ${from} → ${to} for order ${orderId}`);
    } catch (error) {
      logger.error(`[OrderEventBroadcaster] Error broadcasting event:`, error);
    }
  }

  /**
   * Poll for unpublished ORDER_STATUS_CHANGED events and broadcast them
   * This ensures events are delivered even if real-time emission fails
   */
  async pollAndBroadcastPending() {
    try {
      const unpublishedEvents = await OrderEvent.find({
        type: "ORDER_STATUS_CHANGED",
        publishedAt: { $exists: false },
      })
        .sort({ createdAt: 1 })
        .limit(50)
        .lean();

      for (const event of unpublishedEvents) {
        const payload = (event as any).payload;

        await this.broadcastOrderStatusChanged({
          orderId: String((event as any).orderId),
          from: payload.from,
          to: payload.to,
          actorRole: payload.actorRole,
          actorId: payload.actorId,
          timestamp: (event as any).createdAt,
        });

        // Mark as published
        await OrderEvent.updateOne(
          { _id: (event as any)._id },
          { $set: { publishedAt: new Date() } }
        );
      }

      if (unpublishedEvents.length > 0) {
        logger.info(`✅ [OrderEventBroadcaster] Published ${unpublishedEvents.length} pending events`);
      }
    } catch (error) {
      logger.error(`[OrderEventBroadcaster] Error polling pending events:`, error);
    }
  }

  /**
   * Start periodic polling for pending events (fallback mechanism)
   */
  startPolling(intervalMs: number = 5000) {
    setInterval(() => {
      this.pollAndBroadcastPending();
    }, intervalMs);

    logger.info(`✅ [OrderEventBroadcaster] Started polling every ${intervalMs}ms`);
  }
}
