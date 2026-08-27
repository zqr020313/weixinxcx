const cloud = require('wx-server-sdk')
const XLSX = require('xlsx')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

exports.main = async (event, context) => {
  const { records } = event
  if (!records || records.length === 0) {
    return { success: false, message: '无数据可导出' }
  }
  const headers = ['序号', '项目内容', '出库情况', '入库时间', '负责人', '日期']
  const rows = records.map((item, index) => {
    const serialNumber = index + 1
    const project = item.project || ''
    let outInfo = ''
    if (item.operationType === 'out') {
      outInfo = `${item.outDate || ''} ${item.outTime || ''} ${item.outLeader || ''}`.trim()
    }
    let inTime = ''
    if (item.operationType === 'in') {
      inTime = `${item.inDate || ''} ${item.inTime || ''}`.trim()
    }
    const leader = item.outLeader || item.inLeader || ''
    let date = ''
    if (item.createTime) {
      const d = new Date(item.createTime)
      date = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
    }
    return [serialNumber, project, outInfo, inTime, leader, date]
  })
  const wb = XLSX.utils.book_new()
  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows])
  ws['!cols'] = [{ wch: 8 }, { wch: 30 }, { wch: 25 }, { wch: 20 }, { wch: 15 }, { wch: 15 }]
  XLSX.utils.book_append_sheet(wb, ws, '记录')
  const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })
  const now = new Date()
  const timestamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`
  const fileName = `仪器流转记录_${timestamp}.xlsx`
  const uploadRes = await cloud.uploadFile({
    cloudPath: 'exports/' + fileName,
    fileContent: buffer
  })
  return { success: true, fileID: uploadRes.fileID, fileName, count: records.length }
}