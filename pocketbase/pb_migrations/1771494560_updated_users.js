/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_1377172174")

  // update collection data
  unmarshal({
    "authRule": "id = @request.auth.id || spaceId.members ~ @request.auth.id"
  }, collection)

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_1377172174")

  // update collection data
  unmarshal({
    "authRule": ""
  }, collection)

  return app.save(collection)
})
