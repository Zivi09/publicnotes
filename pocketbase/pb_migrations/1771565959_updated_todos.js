/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_113564862")

  // update collection data
  unmarshal({
    "createRule": "@request.auth.id != \"\" && \n(spaceId = \"\" || spaceId.members ~ @request.auth.id)",
    "deleteRule": "authorId = @request.auth.id || \n(spaceId != \"\" && spaceId.owner = @request.auth.id)",
    "updateRule": "authorId = @request.auth.id || \n(spaceId != \"\" && spaceId.owner = @request.auth.id)",
    "viewRule": "(spaceId != \"\" && spaceId.members ~ @request.auth.id) || \n(spaceId = \"\" && (authorId = @request.auth.id || sharedWith ~ @request.auth.id))"
  }, collection)

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_113564862")

  // update collection data
  unmarshal({
    "createRule": "@request.auth.id != \"\"",
    "deleteRule": "spaceId.members ~ @request.auth.id || spaceId.owner = @request.auth.id",
    "updateRule": "spaceId.members ~ @request.auth.id || spaceId.owner = @request.auth.id",
    "viewRule": "spaceId.members ~ @request.auth.id || spaceId.owner = @request.auth.id"
  }, collection)

  return app.save(collection)
})
