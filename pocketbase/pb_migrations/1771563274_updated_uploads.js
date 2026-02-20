/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_121766130")

  // update collection data
  unmarshal({
    "createRule": "@request.auth.id != \"\" && \n(spaceId = \"\" || spaceId.members ~ @request.auth.id)",
    "deleteRule": "authorId = @request.auth.id || \n(spaceId != \"\" && spaceId.owner = @request.auth.id)",
    "updateRule": "authorId = @request.auth.id || \n(spaceId != \"\" && spaceId.owner = @request.auth.id)",
    "viewRule": "(spaceId != \"\" && spaceId.members ~ @request.auth.id) || \n(spaceId = \"\" && (authorId = @request.auth.id || sharedWith ~ @request.auth.id))"
  }, collection)

  // add field
  collection.fields.addAt(4, new Field({
    "cascadeDelete": false,
    "collectionId": "pbc_1377172174",
    "hidden": false,
    "id": "relation2711026173",
    "maxSelect": 1,
    "minSelect": 0,
    "name": "authorId",
    "presentable": false,
    "required": false,
    "system": false,
    "type": "relation"
  }))

  // add field
  collection.fields.addAt(5, new Field({
    "cascadeDelete": false,
    "collectionId": "pbc_1377172174",
    "hidden": false,
    "id": "relation1402259774",
    "maxSelect": 999,
    "minSelect": 0,
    "name": "sharedWith",
    "presentable": false,
    "required": false,
    "system": false,
    "type": "relation"
  }))

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_121766130")

  // update collection data
  unmarshal({
    "createRule": "@request.auth.id != \"\"",
    "deleteRule": "spaceId.members ~ @request.auth.id || spaceId.owner = @request.auth.id",
    "updateRule": "spaceId.members ~ @request.auth.id || spaceId.owner = @request.auth.id",
    "viewRule": "spaceId.members ~ @request.auth.id || spaceId.owner = @request.auth.id"
  }, collection)

  // remove field
  collection.fields.removeById("relation2711026173")

  // remove field
  collection.fields.removeById("relation1402259774")

  return app.save(collection)
})
