const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { recordId, fileId, collection = 'form_data' } = event
  await db.collection(collection).doc(recordId).update({
    data: { images: db.command.push(fileId) }
  })
  return { success: true }
}