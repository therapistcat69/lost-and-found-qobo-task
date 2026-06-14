import cors from "cors";
import express from "express";
import { CreateItemUseCase } from "../../application/use-cases/CreateItemUseCase";
import { GetFoundItemCounterUseCase } from "../../application/use-cases/GetFoundItemCounterUseCase";
import { ListItemsUseCase } from "../../application/use-cases/ListItemsUseCase";
import { MatchItemUseCase } from "../../application/use-cases/MatchItemUseCase";
import { env } from "../config/env";
import { PostgresDatabaseClient } from "../database/PostgresDatabaseClient";
import { pool } from "../database/pool";
import { SupabaseAppDataGateway } from "../supabase/SupabaseAppDataGateway";
import { AnalyticsController } from "../../interface/controllers/AnalyticsController";
import { ChatController } from "../../interface/controllers/ChatController";
import { ConversationController } from "../../interface/controllers/ConversationController";
import { ItemsController } from "../../interface/controllers/ItemsController";
import { createApiRouter } from "../../interface/routes/apiRoutes";

export function createApp() {
  const app = express();
  const databaseClient = new PostgresDatabaseClient(pool);
  const appDataGateway = new SupabaseAppDataGateway();
  const matchItemUseCase = new MatchItemUseCase(databaseClient);
  const createItemUseCase = new CreateItemUseCase(databaseClient, matchItemUseCase, appDataGateway);
  const listItemsUseCase = new ListItemsUseCase(databaseClient, appDataGateway);
  const getFoundItemCounterUseCase = new GetFoundItemCounterUseCase(databaseClient, appDataGateway);

  const itemsController = new ItemsController(listItemsUseCase, createItemUseCase);
  const analyticsController = new AnalyticsController(getFoundItemCounterUseCase);
  const chatController = new ChatController();
  const conversationController = new ConversationController();

  app.use(
    cors({
      origin: env.frontendOrigin
    })
  );
  app.use(express.json({ limit: "2mb" }));
  app.use("/api/v1", createApiRouter(itemsController, analyticsController, chatController, conversationController));

  app.use((error: Error, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
    response.status(500).json({
      message: "An unexpected server error occurred.",
      detail: error.message
    });
  });

  return app;
}
