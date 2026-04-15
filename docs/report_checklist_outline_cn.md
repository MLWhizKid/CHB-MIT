# CHB-MIT 小组技术报告写作清单与目录建议

## 1. 文档用途

本文件用于帮助小组成员统一技术报告的写作结构，确保内容符合课程要求，并与当前项目的真实实现、实验和结果保持一致。  
报告建议控制在 6 页以内，整体风格应尽量接近小型研究论文，结构清晰、实验完整、结果可解释。

---

## 2. 按老师要求整理的写作清单

### 2.1 标题

标题应能准确反映：

- 数据集：`CHB-MIT`
- 任务：`seizure prediction`
- 设定：`patient-level`
- 方法：`CNN-LSTM`、`calibrated CNN-LSTM` 等

可参考标题：

- `Patient-Level Seizure Prediction on CHB-MIT with a Calibrated CNN-LSTM`
- `基于校准 CNN-LSTM 的 CHB-MIT 病人级癫痫发作预测`

---

### 2.2 引言

引言部分至少要说明以下几点：

- 本项目关注的是 `seizure prediction`，不是 `seizure detection`
- 任务背景：希望在发作前提供风险预警
- 数据集背景：CHB-MIT 是 scalp EEG 数据集
- 问题难点：
  - 病人间差异大，patient-level 泛化困难
  - 正负样本极度不平衡
  - 仅靠硬分类输出不够，需要概率和置信信息
- 项目目标：
  - 建立严格的 patient-level 预测流程
  - 输出概率而不是单纯 0/1 标签
  - 比较不同模型和训练策略
  - 分析 calibration 和 uncertainty estimation 的作用
- 可简要提及相关方法方向：
  - CNN 进行局部特征提取
  - LSTM 建模时间上下文
  - calibration 提升概率可信度
  - MC Dropout / ensemble 用于不确定性估计

---

### 2.3 方法

方法部分建议拆成以下子节。

#### 2.3.1 数据预处理

需要写清楚：

- 使用 18 个标准双极通道
- 采样率为 256 Hz
- 每个 EEG 窗口长度为 30 秒
- 信号经过滤波和标准化
- 发作前 30 分钟定义为 `preictal`
- 发作中和发作后样本不参与训练

#### 2.3.2 数据划分

需要写清楚：

- 为什么必须使用 `patient-level split`
- 为什么不能随机按窗口划分 train/test
- 原始 split 的问题：
  - train 正样本比例约 `4.8%`
  - val/test 正样本比例约 `11%`
  - 导致 train 和 eval 分布不一致
- 如何修复：
  - 重建 balanced patient-level split
  - 新的 train / val / test 正样本比例都约 `6.3%`

#### 2.3.3 模型设计

需要写清楚：

- 输入不是单个窗口，而是连续 6 个窗口组成的序列
- 输入上下文长度约为 3 分钟
- `1D CNN` 的作用：提取每个 30 秒窗口内的局部 EEG 特征
- `LSTM` 的作用：建模多个窗口之间的时间演化
- 最终分类头输出 logit，再通过 sigmoid 映射为概率

#### 2.3.4 训练与概率输出

需要写清楚：

- 使用 `BCEWithLogitsLoss`
- 使用 `pos_weight` 处理类别不平衡
- 保留真实类别分布，不使用激进 synthetic balancing
- 使用：
  - dropout
  - weight decay
  - early stopping
  - learning-rate scheduling
  - gradient clipping
- 概率输出为什么比硬分类更有意义
- calibration 如何在 validation 上拟合、在 test 上应用
- UQ 如何基于 MC Dropout / Deep Ensemble 实现

---

### 2.4 实验

实验部分建议包含：

#### 2.4.1 实验设置

- 训练 / 验证 / 测试病人划分
- train / val / test 的样本数和正样本比例
- 关键超参数：
  - `seq_len = 6`
  - `seq_stride = 2`
  - `lr = 1e-4`
  - `dropout = 0.3`
  - `batch_size = 4`
- 评估指标：
  - AUROC
  - AUPRC
  - F1
  - Brier
  - ECE

#### 2.4.2 模型与训练策略对比

建议至少保留以下对比对象：

- `1D CNN baseline`
- `CNN + LSTM (seq10)`
- `Tuned CNN + LSTM`
- `Tuned + Calibration`
- `MC Dropout`
- `Deep Ensemble`

#### 2.4.3 UQ 实验

建议单独写：

- `MC Dropout` 比较的三种 uncertainty score：
  - `predictive_entropy`
  - `std_probs`
  - `mutual_information`
- `Deep Ensemble` 的 uncertainty 结果
- triage / 三分类预警实验：
  - `Alert`
  - `Review`
  - `No Alert`

---

### 2.5 结果

结果部分建议至少包含 3 类结果。

#### 2.5.1 主模型结果

要展示：

- `1D CNN baseline`
- `CNN + LSTM (seq10)`
- `Tuned CNN + LSTM`
- `Deep Ensemble`

建议至少保留以下关键数字：

- Final tuned CNN+LSTM:
  - test `AUROC = 0.797`
  - test `AUPRC = 0.189`
  - test `F1 = 0.189`

#### 2.5.2 Calibration 结果

要展示：

- calibration 前后 `AUROC / AUPRC / F1` 基本不变
- `ECE` 明显下降

关键数字：

- test `ECE: 0.0497 -> 0.0133`
- test `Brier: 0.0602 -> 0.0565`

#### 2.5.3 UQ 结果

要展示：

- `MC Dropout + predictive_entropy`
  - error-detection `AUROC = 0.862`
  - error-detection `AUPRC = 0.484`
- `std_probs`
  - `0.842 / 0.443`
- `mutual_information`
  - `0.781 / 0.302`
- `Deep Ensemble + predictive_entropy`
  - error-detection `AUROC = 0.799`
  - error-detection `AUPRC = 0.238`

---

### 2.6 讨论

讨论部分建议围绕以下内容组织：

- 最重要发现 1：
  - 修正 patient split 比单纯堆复杂模型更关键
- 最重要发现 2：
  - tuned CNN+LSTM 在 held-out test 上综合表现最好
- 最重要发现 3：
  - calibration 显著提升概率可靠性
- 最重要发现 4：
  - MC Dropout 在 error awareness 上是成功的
- 当前局限：
  - 病人数少
  - 单一 split 的方差问题
  - 三分类预警没有稳定做成
- 未来工作：
  - 多 seed / cross-validation
  - event-level warning logic
  - 更强的不确定性驱动决策

---

## 3. 推荐报告目录

下面是当前项目最适合的报告目录。

### Title

`Patient-Level Seizure Prediction on CHB-MIT with a Calibrated CNN-LSTM`

### 1. Introduction

- Background and motivation
- Why seizure prediction is difficult
- Project goal and contribution summary

### 2. Method

#### 2.1 Data preprocessing

- Channel selection
- Filtering and normalization
- Windowing and label definition

#### 2.2 Patient-level data split

- Why patient-level split is necessary
- Problem in the original split
- Balanced split reconstruction

#### 2.3 Model architecture

- Input sequence design
- 1D CNN encoder
- LSTM temporal modeling
- Probability output

#### 2.4 Training strategy

- Loss and imbalance handling
- Regularization and optimization
- Model selection and threshold tuning
- Calibration
- Uncertainty estimation

### 3. Experiments

#### 3.1 Experimental setup

- Dataset split
- Hyperparameters
- Evaluation metrics

#### 3.2 Ablation and model comparison

- 1D CNN baseline
- CNN + LSTM
- Tuned CNN + LSTM
- Deep Ensemble

#### 3.3 Uncertainty estimation experiments

- MC Dropout setup
- Uncertainty score comparison
- Triage / three-way warning evaluation

### 4. Results

#### 4.1 Main predictive performance

#### 4.2 Calibration results

#### 4.3 UQ results

### 5. Discussion

- Key findings
- Why tuned CNN+LSTM was selected
- Why Deep Ensemble was not retained
- Limitations
- Future work

### 6. Conclusion

- Final takeaways

---

## 4. 每一节一句话摘要

这一部分方便写正文时快速展开。

### Introduction

We study patient-level seizure prediction on CHB-MIT and aim to produce reliable risk probabilities rather than only hard class labels.

### Method

We preprocess EEG into 30-second windows, build balanced patient-level splits, and train a CNN-LSTM that outputs calibrated seizure-risk probabilities.

### Experiments

We compare several model and training configurations on held-out patients and further evaluate calibration and uncertainty estimation.

### Results

The tuned and calibrated CNN-LSTM achieved the best overall held-out trade-off, while MC Dropout gave the most useful uncertainty signal.

### Discussion

Data split quality and training stability were more important than simply choosing the most complex model, and stable three-way warning remains future work.

### Conclusion

A calibrated patient-level CNN-LSTM provides the strongest current baseline for this project, with uncertainty estimation offering promising but incomplete extensions.

---

## 5. 最低必须保留的内容

如果最后页数非常紧张，至少要保留以下内容：

### 最低必须保留的实验内容

- 原始 split 问题与 balanced split 修复
- `1D CNN` vs `CNN+LSTM` vs `Tuned CNN+LSTM`
- calibration 结果
- MC Dropout 的最佳 uncertainty score 结果
- Deep Ensemble 为什么没有保留

### 最低必须保留的关键数字

- final test `AUROC = 0.797`
- final test `AUPRC = 0.189`
- final test `F1 = 0.189`
- calibrated test `ECE = 0.0133`
- MC Dropout predictive entropy error-detection `AUROC = 0.862`
- Deep Ensemble test `F1 = 0.020`

---

## 6. 当前建议的分工方式

如果组员要协作写报告，可以按下面方式拆分：

- A 同学：引言 + 相关背景
- B 同学：数据处理 + patient-level split
- C 同学：模型架构 + 训练策略
- D 同学：实验 + 结果
- 全组一起：讨论 + 结论 + 统一润色

如果由我负责继续协助，下一步最适合做的是：

1. 按这个目录扩写成正式中文报告
2. 再压缩到 6 页以内
3. 最后翻译成正式英文版
