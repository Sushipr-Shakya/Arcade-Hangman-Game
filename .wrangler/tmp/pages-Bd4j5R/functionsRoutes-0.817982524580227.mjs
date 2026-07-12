import { onRequestOptions as __api_contact_ts_onRequestOptions } from "C:\\Users\\Sushipr Shakya\\Desktop\\Arcade Hangman\\functions\\api\\contact.ts"
import { onRequestPost as __api_contact_ts_onRequestPost } from "C:\\Users\\Sushipr Shakya\\Desktop\\Arcade Hangman\\functions\\api\\contact.ts"
import { onRequestGet as __api_get_stats_ts_onRequestGet } from "C:\\Users\\Sushipr Shakya\\Desktop\\Arcade Hangman\\functions\\api\\get-stats.ts"
import { onRequestOptions as __api_get_stats_ts_onRequestOptions } from "C:\\Users\\Sushipr Shakya\\Desktop\\Arcade Hangman\\functions\\api\\get-stats.ts"
import { onRequestOptions as __api_save_stats_ts_onRequestOptions } from "C:\\Users\\Sushipr Shakya\\Desktop\\Arcade Hangman\\functions\\api\\save-stats.ts"
import { onRequestPost as __api_save_stats_ts_onRequestPost } from "C:\\Users\\Sushipr Shakya\\Desktop\\Arcade Hangman\\functions\\api\\save-stats.ts"
import { onRequestGet as __api_stats_ts_onRequestGet } from "C:\\Users\\Sushipr Shakya\\Desktop\\Arcade Hangman\\functions\\api\\stats.ts"
import { onRequestOptions as __api_stats_ts_onRequestOptions } from "C:\\Users\\Sushipr Shakya\\Desktop\\Arcade Hangman\\functions\\api\\stats.ts"
import { onRequestPost as __api_stats_ts_onRequestPost } from "C:\\Users\\Sushipr Shakya\\Desktop\\Arcade Hangman\\functions\\api\\stats.ts"
import { onRequest as __api_sync_ts_onRequest } from "C:\\Users\\Sushipr Shakya\\Desktop\\Arcade Hangman\\functions\\api\\sync.ts"

export const routes = [
    {
      routePath: "/api/contact",
      mountPath: "/api",
      method: "OPTIONS",
      middlewares: [],
      modules: [__api_contact_ts_onRequestOptions],
    },
  {
      routePath: "/api/contact",
      mountPath: "/api",
      method: "POST",
      middlewares: [],
      modules: [__api_contact_ts_onRequestPost],
    },
  {
      routePath: "/api/get-stats",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_get_stats_ts_onRequestGet],
    },
  {
      routePath: "/api/get-stats",
      mountPath: "/api",
      method: "OPTIONS",
      middlewares: [],
      modules: [__api_get_stats_ts_onRequestOptions],
    },
  {
      routePath: "/api/save-stats",
      mountPath: "/api",
      method: "OPTIONS",
      middlewares: [],
      modules: [__api_save_stats_ts_onRequestOptions],
    },
  {
      routePath: "/api/save-stats",
      mountPath: "/api",
      method: "POST",
      middlewares: [],
      modules: [__api_save_stats_ts_onRequestPost],
    },
  {
      routePath: "/api/stats",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_stats_ts_onRequestGet],
    },
  {
      routePath: "/api/stats",
      mountPath: "/api",
      method: "OPTIONS",
      middlewares: [],
      modules: [__api_stats_ts_onRequestOptions],
    },
  {
      routePath: "/api/stats",
      mountPath: "/api",
      method: "POST",
      middlewares: [],
      modules: [__api_stats_ts_onRequestPost],
    },
  {
      routePath: "/api/sync",
      mountPath: "/api",
      method: "",
      middlewares: [],
      modules: [__api_sync_ts_onRequest],
    },
  ]