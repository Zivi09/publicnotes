/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_3903888804")

  // update collection data
  unmarshal({
    "name": "notes"
  }, collection)

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_3903888804")

  // update collection data
  unmarshal({
    "name": "note"
  }, collection)

  return app.save(collection)
})
