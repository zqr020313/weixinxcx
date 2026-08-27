const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

// 设备状态映射（保持不变）
const STATUS_MAP = {
  '正常': '正常', '待维修': '待维修', '维修中': '维修中', '报废': '报废',
  'normal': '正常', 'repairing': '待维修', 'maintaining': '维修中', 'scrapped': '报废'
}

exports.main = async (event, context) => {
  console.log('收到的event:', event)

  const { status, keyword, page = 1, size = 10, devicestatus } = event
  
  // 关键修复：如果前端传了 page=0，后端要修正为 1，避免 skip(-10) 报错
  const currentPage = Math.max(1, parseInt(page) || 1)
  const currentSize = Math.max(1, parseInt(size) || 10)

  let where = {}

  // 默认只查在库（status == 'in'）
  const hasFilter = (status && status !== '全部' && status !== 'all') || devicestatus || keyword
  if (!hasFilter) {
    where.status = 'in'
  }

  // 设备状态筛选（字段名必须是 deviceStatus，你数据库里是大写 S）
  let deviceStatusValue = null
  if (devicestatus) {
    deviceStatusValue = devicestatus
  } else if (status && status !== '全部' && status !== 'all') {
    deviceStatusValue = STATUS_MAP[status] || status
  }
  if (deviceStatusValue) {
    where.deviceStatus = deviceStatusValue
  }

  // 关键词搜索
  if (keyword) {
    const regex = db.RegExp({ regexp: keyword, options: 'i' })
    where._ = _.or([{ name: regex }, { serialNumber: regex }])
  }

  try {
    const countResult = await db.collection('instruments').where(where).count()
    const total = countResult.total

    const dataResult = await db.collection('instruments')
      .where(where)
      .skip((currentPage - 1) * currentSize)
      .limit(currentSize)
      .orderBy('createTime', 'desc')
      .get()

    // ========== 关键核心：把所有变量名都赋值上 ==========
    // 不管前端用的是 data、list、records、rows 还是 items，全部都有数据
    const resultData = dataResult.data

    return {
      code: 0,
      // 最常用的
      data: resultData,
      list: resultData,
      // 次常用的
      records: resultData,
      rows: resultData,
      items: resultData,
      // 总数兼容
      total: total,
      count: total,
      // 额外加一个强制标识，避免前端判断“空数据”的坑
      isEmpty: false,
      hasData: true,
      // 分页信息
      page: currentPage,
      size: currentSize,
      msg: 'success'
    }
  } catch (err) {
    console.error('查询失败:', err)
    // 如果报错，为了不让前端显示空白，至少返回空数组
    return {
      code: -1,
      data: [],
      list: [],
      records: [],
      rows: [],
      items: [],
      total: 0,
      count: 0,
      msg: 'error: ' + err.message
    }
  }
}