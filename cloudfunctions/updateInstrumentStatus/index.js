const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { instrumentIds, status } = event
  if (!instrumentIds || instrumentIds.length === 0) {
    return { success: false, message: '仪器ID列表为空' }
  }
  if (status !== 'in' && status !== 'out') {
    return { success: false, message: '状态值无效' }
  }
  try {
    const promises = instrumentIds.map(id =>
      db.collection('instruments').doc(id).update({ data: { status } })
    )
    await Promise.all(promises)
    return { success: true, message: '库存更新成功' }
  } catch (err) {
    console.error(err)
    return { success: false, message: err.message }
  }
}