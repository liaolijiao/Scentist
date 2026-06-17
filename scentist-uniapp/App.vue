<script>
export default {
  onLaunch() {
    console.log('Scentist App Launch')
  },
  onShow() {
    console.log('Scentist App Show')
  },
  onHide() {
    console.log('Scentist App Hide')
  }
}
</script>

<style>
@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@300;400;500;700&family=Noto+Serif+SC:wght@400;600;700&display=swap');

page {
  background-color: #ffffff;
  color: #140502;
  font-family: 'Noto Sans SC', sans-serif;
  margin: 0;
  padding: 0;
  min-height: 100vh;
  box-sizing: border-box;
}

::-webkit-scrollbar {
  display: none;
  width: 0 !important;
  height: 0 !important;
  background: transparent;
}

/* uni-app 原生 button 勿全局 flex，否则会撑成圆块、文字竖排 */
button {
  margin: 0;
  padding: 0;
  border: none;
  background-color: transparent;
  line-height: 1.4;
  font-size: inherit;
  color: inherit;
  box-sizing: border-box;
  border-radius: 0;
}

button::after {
  border: none;
}

input,
textarea {
  display: block;
  width: 100%;
  box-sizing: border-box;
  margin: 0;
  padding: 0 32rpx;
  height: 72rpx;
  line-height: 72rpx;
  font-size: 28rpx;
  color: #473532;
  background-color: rgba(255, 255, 255, 0.78);
  border: 1px solid rgba(216, 183, 141, 0.4);
  border-radius: 20rpx;
  outline: none;
  -webkit-appearance: none;
  appearance: none;
}

input::placeholder {
  color: #c4a8a3;
}

.scent-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  text-align: center;
  white-space: nowrap;
}

.scent-btn.is-busy,
.scent-btn.is-disabled {
  opacity: 0.6;
  pointer-events: none;
}

.font-serif {
  font-family: 'Noto Serif SC', serif !important;
}
</style>
