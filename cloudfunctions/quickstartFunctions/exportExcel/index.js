const cloud = require('wx-server-sdk');
const xlsx = require('node-xlsx');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  try {
    const countResult = await db.collection('form_data').count();
    const total = countResult.total;
    if (total === 0) {
      return { success: false, message: '暂无数据可导出' };
    }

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

    const headers = ['仪器设备', '项目名称', '出库时间', '出库负责人', '入库时间', '入库负责人', '备注', '提交时间', '提交人OpenID'];
    const rows = [headers];

    const formatDate = (date) => {
      if (!date) return '';
      const d = new Date(date);
      return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0') + ' ' + String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0');
    };

    allData.forEach(item => {
      rows.push([
        item.device || '',
        item.project || '',
        formatDate(item.outTime),
        item.outLeader || '',
        formatDate(item.inTime),
        item.inLeader || '',
        item.remark || '',
        formatDate(item.createTime),
        item._openid || ''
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
      count: allData.length
    };
  } catch (err) {
    console.error(err);
    return { success: false, message: err.message };
  }
};