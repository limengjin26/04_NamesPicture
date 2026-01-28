/**
 * 3D地球动画模块
 * 负责管理地球的旋转、停止动画和交互效果
 */

const GlobeManager = {
    // 地球元素
    globeElement: null,

    // 动画状态
    isSpinning: false,
    isStopping: false,

    // 动画配置
    config: {
        spinDuration: 2000, // 旋转动画时长
        stopDuration: 1000,  // 停止动画时长
        finalRotation: 0,   // 最终旋转角度
        selectedStudent: null
    },

    // 初始化地球管理器
    init() {
        this.globeElement = document.getElementById('globe');
        this.bindEvents();
    },

    // 绑定事件
    bindEvents() {
        // 点击事件
        this.globeElement.addEventListener('click', () => {
            if (!this.isSpinning && !this.isStopping) {
                this.startRollCall();
            }
        });

        // 鼠标悬停效果
        this.globeElement.addEventListener('mouseenter', () => {
            if (!this.isSpinning && !this.isStopping) {
                this.globeElement.style.transform = 'rotateY(0deg) rotateX(10deg) scale(1.05)';
            }
        });

        this.globeElement.addEventListener('mouseleave', () => {
            if (!this.isSpinning && !this.isStopping) {
                this.globeElement.style.transform = 'rotateY(0deg) rotateX(10deg) scale(1)';
            }
        });
    },

    // 开始点名
    startRollCall() {
        // 检查是否有学生
        const students = StorageManager.getStudents();
        if (students.length === 0) {
            AttendanceManager.showMessage('请先导入学生名单', 'warning');
            return;
        }

        // 防止重复点击
        if (this.isSpinning || this.isStopping) {
            return;
        }

        // 开始旋转
        this.isSpinning = true;
        this.globeElement.classList.add('spinning');
        this.globeElement.classList.remove('stopped');

        // 添加点击效果
        this.globeElement.classList.add('clicked');

        // 隐藏信息
        this.hideGlobeInfo();

        // 2秒后开始停止
        setTimeout(() => {
            this.stopRollCall();
        }, this.config.spinDuration);

        // 移除点击效果
        setTimeout(() => {
            this.globeElement.classList.remove('clicked');
        }, 600);
    },

    // 停止点名
    stopRollCall() {
        if (this.isStopping) return;

        this.isSpinning = false;
        this.isStopping = true;

        // 获取随机学生
        const student = AttendanceManager.getRandomStudent();
        if (!student) {
            this.showGlobeInfo('错误', '无法获取学生数据');
            this.resetGlobe();
            return;
        }

        this.config.selectedStudent = student;

        // 计算停止位置
        this.calculateStopPosition();

        // 开始停止动画
        this.globeElement.classList.remove('spinning');
        this.globeElement.classList.add('stopped');

        // 显示停止信息
        this.showGlobeInfo('点名结果', student.name);

        // 动画完成后重置状态
        setTimeout(() => {
            this.isStopping = false;
            this.globeElement.classList.remove('stopped');
            this.selectStudent(student);
        }, this.config.stopDuration);
    },

    // 计算停止位置
    calculateStopPosition() {
        // 基于学生ID生成一个伪随机但固定的位置
        const seed = this.config.selectedStudent.id.charCodeAt(0);
        const random = (seed * 9301 + 49297) % 233280 / 233280;

        // 将随机数转换为旋转角度
        const rotations = Math.floor(random * 3) + 2; // 2-5圈
        const finalAngle = (random * 360) + (rotations * 360);

        // 设置CSS变量
        this.globeElement.style.setProperty('--final-rotation', `${finalAngle}deg`);
    },

    // 选择学生
    selectStudent(student) {
        // 选中学生
        AttendanceManager.selectStudent(student);

        // 更新地球显示
        this.updateGlobeDisplay(student);

        // 添加选中动画
        const studentElement = document.querySelector(`[data-id="${student.id}"]`);
        if (studentElement) {
            studentElement.classList.add('student-selected');
            setTimeout(() => {
                studentElement.classList.remove('student-selected');
            }, 500);
        }
    },

    // 更新地球显示
    updateGlobeDisplay(student) {
        // 可以在这里添加地球视觉变化
        // 例如改变颜色、添加光效等
        this.globeElement.style.boxShadow = `
            0 0 80px rgba(46, 204, 113, 0.6),
            inset -30px -30px 60px rgba(0, 0, 0, 0.3),
            inset 30px 30px 60px rgba(255, 255, 255, 0.1)
        `;

        // 3秒后恢复
        setTimeout(() => {
            this.globeElement.style.boxShadow = `
                0 0 60px rgba(30, 60, 114, 0.4),
                inset -30px -30px 60px rgba(0, 0, 0, 0.3),
                inset 30px 30px 60px rgba(255, 255, 255, 0.1)
            `;
        }, 3000);
    },

    // 显示地球信息
    showGlobeInfo(title, subtitle) {
        const infoElement = document.getElementById('globeInfo');
        const infoTitle = infoElement.querySelector('.info-title');
        const infoSubtitle = infoElement.querySelector('.info-subtitle');

        infoTitle.textContent = title;
        infoSubtitle.textContent = subtitle;

        infoElement.classList.add('visible');
    },

    // 隐藏地球信息
    hideGlobeInfo() {
        const infoElement = document.getElementById('globeInfo');
        infoElement.classList.remove('visible');
    },

    // 重置地球状态
    resetGlobe() {
        this.isSpinning = false;
        this.isStopping = false;
        this.config.selectedStudent = null;
        this.globeElement.classList.remove('spinning', 'stopped');
        this.showGlobeInfo('点击开始点名', '系统将随机选择一名学生');
    },

    // 强制停止动画
    forceStop() {
        if (this.isSpinning || this.isStopping) {
            this.isSpinning = false;
            this.isStopping = false;
            this.globeElement.classList.remove('spinning', 'stopped');
            this.globeElement.style.animation = 'none';
            this.globeElement.offsetHeight; // 触发重绘
            this.globeElement.style.animation = '';
            this.showGlobeInfo('点击开始点名', '系统将随机选择一名学生');
        }
    },

    // 创建自定义地球效果
    createCustomEffect(type) {
        switch (type) {
            case 'rainbow':
                this.globeElement.style.background = `
                    linear-gradient(135deg,
                        #ff0000 0%,
                        #ff7f00 14.28%,
                        #ffff00 28.56%,
                        #00ff00 42.84%,
                        #0000ff 57.12%,
                        #4b0082 71.4%,
                        #9400d3 85.68%,
                        #ff0000 100%)
                `;
                break;
            case 'galaxy':
                this.globeElement.style.background = `
                    radial-gradient(circle at 30% 30%, #4a148c 0%, #1a237e 30%, #0d47a1 60%, #01579b 100%),
                    radial-gradient(circle at 70% 70%, rgba(255, 255, 255, 0.1) 0%, transparent 50%)
                `;
                this.globeElement.style.backgroundSize = '100% 100%, 200% 200%';
                break;
            case 'fire':
                this.globeElement.style.background = `
                    radial-gradient(circle at 30% 30%, #ff6b35 0%, #f7931e 30%, #ff9800 60%, #ff5722 100%)
                `;
                break;
            default:
                this.resetGlobeStyle();
        }
    },

    // 重置地球样式
    resetGlobeStyle() {
        this.globeElement.style.background = 'linear-gradient(135deg, #1e3c72 0%, #2a5298 50%, #1e3c72 100%)';
        this.globeElement.style.backgroundSize = '100% 100%';
    },

    // 获取地球状态
    getGlobeState() {
        return {
            isSpinning: this.isSpinning,
            isStopping: this.isStopping,
            selectedStudent: this.config.selectedStudent
        };
    },

    // 设置旋转速度
    setRotationSpeed(speed) {
        // speed: slow (30s), normal (20s), fast (10s)
        const duration = {
            slow: 30,
            normal: 20,
            fast: 10
        };

        const keyframes = `
            @keyframes rotate {
                from { transform: rotateY(0deg) rotateX(10deg); }
                to { transform: rotateY(360deg) rotateX(10deg); }
            }
        `;

        // 更新CSS
        const styleElement = document.getElementById('globeRotationStyle') || document.createElement('style');
        styleElement.id = 'globeRotationStyle';
        styleElement.textContent = keyframes.replace('20s', `${duration[speed]}s`);
        document.head.appendChild(styleElement);
    }
};