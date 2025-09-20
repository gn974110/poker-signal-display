import { createApp } from 'vue'
<<<<<<< HEAD
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import 'element-plus/dist/index.css'
import 'element-plus/theme-chalk/dark/css-vars.css'

import App from './App.vue'
import router from './router'

// 創建 Vue 應用實例
=======
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import 'element-plus/theme-chalk/dark/css-vars.css'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import zhCn from 'element-plus/dist/locale/zh-cn.mjs'

import App from './App.vue'
import router from './router'
import { createPinia } from 'pinia'

// 導入響應式樣式
import './styles/responsive.css'

// 創建應用實例
>>>>>>> epic/poker-signal-display
const app = createApp(App)

// 註冊 Element Plus 圖標
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

// 使用插件
app.use(createPinia())
app.use(router)
app.use(ElementPlus, {
<<<<<<< HEAD
  // Element Plus 中文本地化配置
  locale: {
    name: 'zh-cn',
    el: {
      colorpicker: {
        confirm: '確定',
        clear: '清空'
      },
      datepicker: {
        now: '此刻',
        today: '今天',
        cancel: '取消',
        clear: '清空',
        confirm: '確定',
        selectDate: '選擇日期',
        selectTime: '選擇時間',
        startDate: '開始日期',
        startTime: '開始時間',
        endDate: '結束日期',
        endTime: '結束時間',
        prevYear: '前一年',
        nextYear: '後一年',
        prevMonth: '上個月',
        nextMonth: '下個月',
        year: '年',
        month1: '1月',
        month2: '2月',
        month3: '3月',
        month4: '4月',
        month5: '5月',
        month6: '6月',
        month7: '7月',
        month8: '8月',
        month9: '9月',
        month10: '10月',
        month11: '11月',
        month12: '12月',
        weeks: {
          sun: '日',
          mon: '一',
          tue: '二',
          wed: '三',
          thu: '四',
          fri: '五',
          sat: '六'
        },
        months: {
          jan: '一月',
          feb: '二月',
          mar: '三月',
          apr: '四月',
          may: '五月',
          jun: '六月',
          jul: '七月',
          aug: '八月',
          sep: '九月',
          oct: '十月',
          nov: '十一月',
          dec: '十二月'
        }
      },
      select: {
        loading: '加載中',
        noMatch: '無匹配數據',
        noData: '無數據',
        placeholder: '請選擇'
      },
      cascader: {
        noMatch: '無匹配數據',
        loading: '加載中',
        placeholder: '請選擇',
        noData: '暫無數據'
      },
      pagination: {
        goto: '前往',
        pagesize: '條/頁',
        total: '共 {total} 條',
        pageClassifier: '頁',
        page: '頁',
        prev: '上一頁',
        next: '下一頁',
        currentPage: '第 {pager} 頁',
        prevPages: '向前 {pager} 頁',
        nextPages: '向後 {pager} 頁'
      },
      messagebox: {
        title: '提示',
        confirm: '確定',
        cancel: '取消',
        error: '輸入的數據不合法!'
      },
      upload: {
        deleteTip: '按 delete 鍵可刪除',
        delete: '刪除',
        preview: '查看圖片',
        continue: '繼續上傳'
      },
      table: {
        emptyText: '暫無數據',
        confirmFilter: '篩選',
        resetFilter: '重置',
        clearFilter: '全部',
        sumText: '合計'
      },
      tree: {
        emptyText: '暫無數據'
      },
      transfer: {
        noMatch: '無匹配數據',
        noData: '無數據',
        titles: ['列表 1', '列表 2'],
        filterPlaceholder: '請輸入搜索內容',
        noCheckedFormat: '共 {total} 項',
        hasCheckedFormat: '已選 {checked}/{total} 項'
      },
      image: {
        error: '加載失敗'
      },
      pageHeader: {
        title: '返回'
      },
      popconfirm: {
        confirmButtonText: '確定',
        cancelButtonText: '取消'
      }
    }
  }
=======
  locale: zhCn,
  size: 'default'
>>>>>>> epic/poker-signal-display
})

// 掛載應用
app.mount('#app')