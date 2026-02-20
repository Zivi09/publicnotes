/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_1377172174")

  // update collection data
  unmarshal({
    "indexes": [
      "CREATE UNIQUE INDEX `idx_tokenKey_u095s2ko4i` ON `users` (`tokenKey`)",
      "CREATE UNIQUE INDEX `idx_email_u095s2ko4i` ON `users` (`email`) WHERE `email` != ''"
    ],
    "name": "users"
  }, collection)

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_1377172174")

  // update collection data
  unmarshal({
    "indexes": [
      "CREATE UNIQUE INDEX `idx_tokenKey_u095s2ko4i` ON `user` (`tokenKey`)",
      "CREATE UNIQUE INDEX `idx_email_u095s2ko4i` ON `user` (`email`) WHERE `email` != ''"
    ],
    "name": "user"
  }, collection)

  return app.save(collection)
})
