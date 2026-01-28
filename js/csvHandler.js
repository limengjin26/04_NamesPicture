/**
 * CSV处理模块
 * 负责导入和导出CSV格式的学生数据
 */

const CSVHandler = {
    // 解析CSV文本为学生数组
    parseCSV: function(text) {
        const lines = text.trim().split('\n');
        const students = [];

        // 检查是否有标题行
        let startIndex = 0;
        const firstLine = lines[0];
        if (firstLine.includes('学号') || firstLine.includes('姓名') ||
            firstLine.includes('班级') || firstLine.includes('专业')) {
            startIndex = 1;
        }

        // 解析每一行
        for (let i = startIndex; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line) continue;

            // 处理引号内的字段
            const fields = this.parseCSVLine(line);

            // 验证数据
            if (fields.length < 2) {
                console.warn(`Line ${i + 1}: Insufficient fields - ${line}`);
                continue;
            }

            const [id, name, className = '', major = ''] = fields;

            // 验证必填字段
            if (!id.trim() || !name.trim()) {
                console.warn(`Line ${i + 1}: Empty ID or name - ${line}`);
                continue;
            }

            // 清理数据
            const student = {
                id: id.trim(),
                name: name.trim(),
                className: className.trim(),
                major: major.trim()
            };

            // 生成学号（如果为空）
            if (!student.id) {
                student.id = this.generateId(student.name);
            }

            students.push(student);
        }

        return students;
    },

    // 解析CSV行（处理引号内的逗号）
    parseCSVLine: function(line) {
        const fields = [];
        let current = '';
        let inQuotes = false;

        for (let i = 0; i < line.length; i++) {
            const char = line[i];

            if (char === '"') {
                inQuotes = !inQuotes;
            } else if (char === ',' && !inQuotes) {
                fields.push(current);
                current = '';
            } else {
                current += char;
            }
        }

        // 添加最后一个字段
        fields.push(current);

        // 清理字段两端的引号和空格
        return fields.map(field =>
            field.replace(/^"|"$/g, '').trim()
        );
    },

    // 生成基于姓名的ID
    generateId: function(name) {
        // 将中文姓名转换为拼音首字母
        const pinyinInitials = name.replace(/[^\u4e00-\u9fa5]/g, '').split('');
        let initials = '';

        for (let char of pinyinInitials) {
            // 简单的拼音首字母映射（常见汉字）
            const map = {
                '张': 'Z', '李': 'L', '王': 'W', '刘': 'L', '陈': 'C',
                '杨': 'Y', '黄': 'H', '周': 'Z', '吴': 'W', '徐': 'X',
                '孙': 'S', '朱': 'Z', '马': 'M', '胡': 'H', '郭': 'G',
                '林': 'L', '何': 'H', '高': 'G', '罗': 'L', '郑': 'Z',
                '梁': 'L', '谢': 'X', '宋': 'S', '唐': 'T', '许': 'X',
                '韩': 'H', '冯': 'F', '邓': 'D', '曹': 'C', '彭': 'P',
                '曾': 'Z', '萧': 'X', '田': 'T', '董': 'D', '潘': 'P',
                '袁': 'Y', '于': 'Y', '蒋': 'J', '蔡': 'C', '余': 'Y',
                '杜': 'D', '叶': 'Y', '程': 'C', '苏': 'S', '魏': 'W',
                '吕': 'L', '丁': 'D', '任': 'R', '沈': 'S', '姚': 'Y',
                '卢': 'L', '姜': 'J', '崔': 'C', '钟': 'Z', '谭': 'T',
                '陆': 'L', '汪': 'W', '范': 'F', '金': 'J', '石': 'S',
                '廖': 'L', '贾': 'J', '夏': 'X', '韦': 'W', '付': 'F',
                '方': 'F', '白': 'B', '邹': 'Z', '孟': 'M', '熊': 'X',
                '秦': 'Q', '邱': 'Q', '江': 'J', '尹': 'Y', '薛': 'X',
                '闫': 'Y', '段': 'D', '雷': 'L', '侯': 'H', '龙': 'L',
                '史': 'S', '陶': 'T', '黎': 'L', '贺': 'H', '顾': 'G',
                '毛': 'M', '郝': 'H', '龚': 'G', '邵': 'S', '万': 'W',
                '钱': 'Q', '严': 'Y', '赖': 'L', '覃': 'Q', '洪': 'H',
                '武': 'W', '孔': 'K', '汤': 'T', '向': 'X', '常': 'C',
                '温': 'W', '康': 'K', '施': 'S', '文': 'W', '牛': 'N',
                '季': 'J', '章': 'Z', '鲁': 'L', '葛': 'G', '伍': 'W',
                '韦': 'W', '申': 'S', '尤': 'Y', '毕': 'B', '聂': 'N',
                '柴': 'C', '瞿': 'Q', '焦': 'J', '向': 'X', '柳': 'L',
                '邢': 'X', '路': 'L', '岳': 'Y', '齐': 'Q', '沿': 'Y',
                '梅': 'M', '莫': 'M', '庄': 'Z', '辛': 'X', '管': 'G',
                '祝': 'Z', '左': 'Z', '涂': 'T', '谷': 'G', '祁': 'Q',
                '时': 'S', '倪': 'N', '侯': 'H', '卞': 'B', '米': 'M',
                '贝': 'B', '明': 'M', '臧': 'Z', '计': 'J', '伏': 'F',
                '成': 'C', '戴': 'D', '谈': 'T', '宋': 'S', '茅': 'M',
                '庞': 'P', '熊': 'X', '纪': 'J', '舒': 'S', '屈': 'Q',
                '项': 'X', '祝': 'Z', '董': 'D', '梁': 'L', '杜': 'D',
                '阮': 'R', '蓝': 'L', '闵': 'M', '席': 'X', '季': 'J',
                '麻': 'M', '强': 'Q', '贾': 'J', '路': 'L', '娄': 'L',
                '危': 'W', '江': 'J', '童': 'T', '颜': 'Y', '郭': 'G',
                '梅': 'M', '盛': 'S', '刁': 'D', '钟': 'Z', '徐': 'X',
                '丘': 'Q', '骆': 'L', '高': 'G', '夏': 'X', '蔡': 'C',
                '田': 'T', '樊': 'F', '胡': 'H', '凌': 'L', '霍': 'H',
                '虞': 'Y', '万': 'W', '柯': 'K', '卢': 'L', '柯': 'K',
                '缪': 'M', '宗': 'Z', '童': 'T', '裴': 'P', '席': 'X',
                '季': 'J', '梅': 'M', '盛': 'S', '林': 'L', '刁': 'D',
                '钟': 'Z', '徐': 'X', '丘': 'Q', '骆': 'L', '高': 'G',
                '夏': 'X', '蔡': 'C', '田': 'T', '樊': 'F', '胡': 'H'
            };

            const initial = map[char] || char.charAt(0).toUpperCase();
            initials += initial;
        }

        // 添加随机数确保唯一性
        const timestamp = Date.now().toString().slice(-3);
        const random = Math.floor(Math.random() * 900) + 100;
        return initials + timestamp + random;
    },

    // 导出学生数据为CSV
    exportStudents: function(students, includeHeader = true) {
        if (!students || students.length === 0) {
            return '';
        }

        // 创建CSV内容
        let csv = '';

        // 添加标题行
        if (includeHeader) {
            csv += '学号,姓名,班级,专业\n';
        }

        // 添加数据行
        students.forEach(student => {
            const row = [
                `"${student.id}"`,
                `"${student.name}"`,
                `"${student.className || ''}"`,
                `"${student.major || ''}"`
            ];
            csv += row.join(',') + '\n';
        });

        return csv;
    },

    // 导出签到记录为CSV
    exportRecords: function(records, students, includeHeader = true) {
        if (!records || records.length === 0) {
            return '';
        }

        // 创建CSV内容
        let csv = '';

        // 添加标题行
        if (includeHeader) {
            csv += '时间,学号,姓名,状态\n';
        }

        // 添加数据行
        records.forEach(record => {
            const student = students.find(s => s.id === record.studentId);
            const studentName = student ? student.name : '未知学生';

            const time = new Date(record.timestamp).toLocaleString('zh-CN');
            const statusMap = {
                'present': '正常',
                'late': '迟到',
                'absent': '缺席'
            };

            const row = [
                `"${time}"`,
                `"${record.studentId}"`,
                `"${studentName}"`,
                `"${statusMap[record.status] || record.status}"`
            ];
            csv += row.join(',') + '\n';
        });

        return csv;
    },

    // 从文件读取CSV
    readFromFile: function(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = function(e) {
                try {
                    let text = e.target.result;

                    // 尝试解析UTF-8
                    try {
                        const students = this.parseCSV(text);
                        resolve(students);
                        return;
                    } catch (e) {
                        // UTF-8解析失败，尝试GBK
                    }

                    // 如果UTF-8失败，尝试转换GBK编码
                    // 注意：这不是完美的GBK解码，但对于常见情况够用
                    try {
                        // 移除BOM（如果存在）
                        if (text.charCodeAt(0) === 0xFEFF) {
                            text = text.slice(1);
                        }

                        // 尝试用GBK解析（通过TextDecoder）
                        const decoder = new TextDecoder('gbk', { fatal: false });
                        const bytes = new Uint8Array(
                            Array.from(text).map(char => char.charCodeAt(0))
                        );
                        const decodedText = decoder.decode(bytes);

                        const students = this.parseCSV(decodedText);
                        resolve(students);
                    } catch (e) {
                        // 如果GBK也失败，抛出错误
                        throw new Error('文件编码不支持，请确保文件使用UTF-8或GBK编码');
                    }
                } catch (error) {
                    reject(error);
                }
            }.bind(this);

            reader.onerror = function() {
                reject(new Error('文件读取失败'));
            };

            // 首先尝试以UTF-8读取
            reader.readAsText(file, 'UTF-8');

            // 如果失败，会尝试GBK解码
        });
    },

    // 验证CSV数据
    validateCSVData: function(students) {
        const errors = [];
        const warnings = [];
        const ids = new Set();

        students.forEach((student, index) => {
            // 检查学号重复
            if (ids.has(student.id)) {
                errors.push(`第 ${index + 1} 行：学号 "${student.id}" 重复`);
            }
            ids.add(student.id);

            // 检查必填字段
            if (!student.id) {
                errors.push(`第 ${index + 1} 行：学号不能为空`);
            }
            if (!student.name) {
                errors.push(`第 ${index + 1} 行：姓名不能为空`);
            }

            // 检查字段长度
            if (student.id && student.id.length > 20) {
                warnings.push(`第 ${index + 1} 行：学号过长`);
            }
            if (student.name && student.name.length > 10) {
                warnings.push(`第 ${index + 1} 行：姓名过长`);
            }
        });

        return { valid: errors.length === 0, errors, warnings };
    },

    // 下载CSV文件
    downloadCSV: function(content, filename) {
        this.downloadFile(content, filename, 'text/csv;charset=utf-8;');
    },

    // 通用文件下载函数
    downloadFile: function(content, filename, mimeType = 'text/plain;charset=utf-8;') {
        const blob = new Blob([content], { type: mimeType });
        const link = document.createElement('a');

        if (link.download !== undefined) {
            const url = URL.createObjectURL(blob);
            link.setAttribute('href', url);
            link.setAttribute('download', filename);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();

            // 清理
            setTimeout(() => {
                document.body.removeChild(link);
                URL.revokeObjectURL(url);
            }, 100);
        }
    },

    // 下载JSON文件
    downloadJSON: function(data, filename) {
        const jsonData = JSON.stringify(data, null, 2);
        this.downloadFile(jsonData, filename, 'application/json;charset=utf-8;');
    }
};