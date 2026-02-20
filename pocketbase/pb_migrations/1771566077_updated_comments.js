/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_533777971")

  // update collection data
  unmarshal({
    "createRule": "@request.auth.id != \"\" && \n(spaceId = \"\" || spaceId.members ~ @request.auth.id)",
    "deleteRule": "authorId = @request.auth.id || \n(spaceId != \"\" && spaceId.owner = @request.auth.id)",
    "updateRule": "authorId = @request.auth.id || \n(spaceId != \"\" && spaceId.owner = @request.auth.id)",
    "viewRule": ""
  }, collection)

  // add field
  collection.fields.addAt(5, new Field({
    "cascadeDelete": false,
    "collectionId": "pbc_3929545014",
    "hidden": false,
    "id": "relation3816244959",
    "maxSelect": 1,
    "minSelect": 0,
    "name": "spaceId",
    "presentable": false,
    "required": false,
    "system": false,
    "type": "relation"
  }))

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_533777971")

  // update collection data
  unmarshal({
    "createRule": null,
    "deleteRule": null,
    "updateRule": null,
    "viewRule": null
  }, collection)

  // remove field
  collection.fields.removeById("relation3816244959")

  return app.save(collection)
})
