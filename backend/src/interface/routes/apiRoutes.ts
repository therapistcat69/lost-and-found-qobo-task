import { Router } from "express";
import { AnalyticsController } from "../controllers/AnalyticsController";
import { ChatController } from "../controllers/ChatController";
import { ConversationController } from "../controllers/ConversationController";
import { ItemsController } from "../controllers/ItemsController";
import { authenticateSupabaseJwt } from "../middleware/authenticateSupabaseJwt";

export function createApiRouter(
  itemsController: ItemsController,
  analyticsController: AnalyticsController,
  chatController: ChatController,
  conversationController: ConversationController
): Router {
  const router = Router();

  router.get("/health", (_request, response) => {
    response.json({ status: "ok" });
  });

  router.post("/chat", chatController.chat.bind(chatController));
  router.post("/chatbot", chatController.chat.bind(chatController));

  router.use(authenticateSupabaseJwt);

  router.get("/items", itemsController.listItems);
  router.get("/items/lost", itemsController.listLostItems);
  router.post("/items/lost", itemsController.createLostItem);
  router.get("/items/found", itemsController.listFoundItems);
  router.post("/items/found", itemsController.createFoundItem);
  router.get("/items/:itemId/conversations", conversationController.listItemConversations);
  router.get("/analytics/counter", analyticsController.getFoundCounter);
  router.get("/analytics/summary", analyticsController.getSummary);
  router.get("/conversations", conversationController.listInboxConversations);
  router.post("/conversations", conversationController.createConversation);
  router.get("/conversations/:conversationId/messages", conversationController.listMessages);
  router.post("/conversations/:conversationId/messages", conversationController.sendMessage);

  return router;
}
