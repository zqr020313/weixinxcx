const cloud = require('wx-server-sdk');
const xlsx = require('node-xlsx');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  const isAdmin = await checkIsAdmin(openid);
  if (!isAdmin) {
    return { success: false, message: '无权限导出数据' };
  }

  try {
    let records = event.records;
    if (!records || records.length === 0) {
      const countResult = await db.collection('form_data').count();
      const total = countResult.total;
      if (total === 0) return { success: false, message: '暂无数据可导出' };
      const MAX_LIMIT = 100;
      const batchTimes = Math.ceil(total / MAX_LIMIT);
      const allData = [];
      for (let i = 0; i < batchTimes; i++) {
        const res = await db.collection('form_data')
          .skip(i * MAX_LIMIT)
          .limit(MAX_LIMIT)
          .orderBy('createTime', 'desc')
          .get();
        allData.push(...res.data);
      }
      records = allData;
    }

    const formatDate = (date) => {
      if (!date) return '';
      const d = new Date(date);
      return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0') + ' ' + String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0');
    };

    const headers = ['仪器设备', '项目名称', '出库时间', '出库负责人', '入库时间', '入库负责人', '备注', '提交时间', '确认状态'];
    const rows = [headers];

    records.forEach(item => {
      let deviceName = item.instrumentNamesStr || item.device || (item.instrumentNames && item.instrumentNames.join('、')) || '未知';
      rows.push([
        deviceName,
        item.project || '',
        formatDate(item.outTime),
        item.outLeader || '',
        formatDate(item.inTime),
        item.inLeader || '',
        item.remark || '',
        formatDate(item.createTime),
        item.confirmStatus === 'confirmed' ? '已确认' : '待确认'
      ]);
    });

    const buffer = xlsx.build([{ name: '仪器流转记录', data: rows }]);
    const fileName = `仪器记录_${Date.now()}.xlsx`;
    const uploadResult = await cloud.uploadFile({
      cloudPath: `exports/${fileName}`,
      fileContent: buffer
    });
    const tempFileResult = await cloud.getTempFileURL({
      fileList: [uploadResult.fileID]
    });

    return {
      success: true,
      tempFileURL: tempFileResult.fileList[0].tempFileURL,
      fileName: fileName,
      count: records.length
    };
  } catch (err) {
    console.error('导出失败:', err);
    return { success: false, message: err.message || '导出失败' };
  }
};

async function checkIsAdmin(openid) {
  const db = cloud.database();
  const res = await db.collection('admins').where({ openid: openid }).get();
  return res.data.length > 0;
}