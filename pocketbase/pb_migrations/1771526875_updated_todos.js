/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_113564862")

  // update collection data
  unmarshal({
    "createRule": "@request.auth.id != \"\"",
    "deleteRule": "spaceId.members ~ @request.auth.id || spaceId.owner = @request.auth.id",
    "listRule": "spaceId.members ~ @request.auth.id || spaceId.owner = @request.auth.id",
    "updateRule": "spaceId.members ~ @request.auth.id || spaceId.owner = @request.auth.id",
    "viewRule": "spaceId.members ~ @request.auth.id || spaceId.owner = @request.auth.id"
  }, collection)

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_113564862")

  // update collection data
  unmarshal({
    "createRule": null,
    "deleteRule": "authorId = @request.auth.id || \nspaceId.owner = @request.auth.id\n",
    "listRule": null,
    "updateRule": "authorId = @request.auth.id || \nspaceId.owner = @request.auth.id\n",
    "viewRule": "spaceId.members ~ @request.auth.id || \nsharedWith ~ @request.auth.id || \nauthorId = @request.auth.id\n"
  }, collection)

  return app.save(collection)
})
