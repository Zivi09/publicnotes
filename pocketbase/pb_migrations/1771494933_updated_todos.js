/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_113564862")

  // update collection data
  unmarshal({
    "deleteRule": "authorId = @request.auth.id || \nspaceId.owner = @request.auth.id\n",
    "updateRule": "authorId = @request.auth.id || \nspaceId.owner = @request.auth.id\n",
    "viewRule": "spaceId.members ~ @request.auth.id || \nsharedWith ~ @request.auth.id || \nauthorId = @request.auth.id\n"
  }, collection)

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_113564862")

  // update collection data
  unmarshal({
    "deleteRule": null,
    "updateRule": null,
    "viewRule": null
  }, collection)

  return app.save(collection)
})
