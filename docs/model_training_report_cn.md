# CHB-MIT 癫痫发作预测项目报告草稿
## 代码架构、模型设计与训练策略部分

## 1. 引言

本项目基于 CHB-MIT Scalp EEG Database，构建一个面向癫痫发作预测（seizure prediction）的深度学习系统。与传统的癫痫发作检测（seizure detection）不同，本项目并不关注患者“此刻是否正在发作”，而是关注“当前 EEG 片段是否处在发作前风险阶段（preictal period）”，从而为未来发作提供提前预警的可能性。

在整个项目中，我负责的主要内容包括：

- 数据进入模型前的整体代码架构设计
- 患者级数据划分与训练数据流组织
- 基线模型与时序模型的实现
- 训练流程、超参数设置和模型选择策略
- 概率输出、校准（calibration）和后续不确定性估计（uncertainty estimation）的接入

本报告重点总结该部分的设计 rationale、代码实现、训练流程、实验结果及其技术含义。

---

## 2. 项目目标与任务定义

本项目的目标是：给定当前一段 EEG 历史信号，输出该样本属于 preictal 状态的概率，即未来癫痫发作风险分数（future seizure-risk probability）。

在标签定义上，本项目采用如下策略：

- `preictal`：发作开始前 30 分钟内的 EEG 片段，标记为正类
- `interictal`：非发作、非发作前的正常 EEG 片段，标记为负类
- `ictal + postictal`：发作期和发作后阶段的片段不参与训练

因此，本项目本质上是一个高度不平衡的二分类概率预测问题，但在决策层面又希望进一步支持风险评分、校准概率和不确定性分析。

---

## 3. 整体代码架构

本项目的代码架构可以分为五个层次：

1. 原始 EEG 预处理层
2. 患者级数据划分层
3. 序列数据集与数据加载层
4. 深度学习模型层
5. 训练、评估、校准与 UQ 扩展层

核心脚本如下：

- `E:\CHB-MIT\DeepLearning_ref\preprocess.py`
  - 原始 EDF 数据预处理、通道选择、滤波、窗口切分、标签生成
- `E:\CHB-MIT\make_balanced_split.py`
  - 重新构建更平衡的 patient-level split
- `E:\CHB-MIT\train_cnn_lstm.py`
  - 序列数据集定义、CNN+LSTM 模型、训练循环、验证、测试、模型保存
- `E:\CHB-MIT\calibrate_predictions.py`
  - 概率校准（temperature scaling、Platt scaling、isotonic）
- `E:\CHB-MIT\uq_mcdropout.py`
  - 基于 MC Dropout 的不确定性估计
- `E:\CHB-MIT\deep_ensemble_uq.py`
  - 基于 Deep Ensemble 的不确定性聚合与 triage 评估

这种架构的好处是：

- 数据处理、训练、校准和 UQ 分工清晰
- 主模型训练流程与后处理流程解耦
- 后续更换模型、修改 split 或扩展 UQ 方法时，不需要重写整个管线

---

## 4. 数据预处理与输入表示

### 4.1 原始 EEG 预处理

原始 CHB-MIT 数据以 EDF 文件形式存储。为了形成统一、可训练的输入，本项目预处理流程包括：

- 选取 18 个标准双极导联
- 对信号进行 0.5-50 Hz 带通滤波
- 施加 60 Hz notch 滤波，减少工频噪声
- 对每个通道进行 z-score 标准化
- 根据 seizure summary 生成逐时刻标签
- 将连续信号切分为固定长度窗口

最终，每个病人保存为：

- `windows.npy`
- `labels.npy`
- `meta.json`

### 4.2 窗口级输入

预处理后，每个 EEG 窗口具有如下形式：

- 窗口长度：30 秒
- 通道数：18
- 采样率：256 Hz

也就是说，每个窗口的张量形状约为：

- `[18, 7680]`

### 4.3 序列级输入

由于癫痫预测是一个时序问题，仅使用单窗口输入不能充分利用 EEG 随时间的演化信息。因此，在训练阶段，本项目没有直接把单个 30 秒窗口输入模型，而是把连续多个窗口组成一个序列样本。

最终主模型使用的最佳配置是：

- `seq_len = 6`
- `seq_stride = 2`

这意味着：

- 每个输入样本由连续 6 个 30 秒窗口组成
- 总上下文长度约为 3 分钟
- 相邻样本之间按 2 个窗口滑动，而不是 1 个窗口

这样既能保留时间上下文，又能减少过度重叠带来的样本冗余。

---

## 5. 患者级数据划分与 split 重构

### 5.1 为什么不能用随机窗口划分

本项目采用 patient-level split，而不是 random window-level split，主要原因是 EEG 具有很强的病人特异性。如果随机按窗口划分训练集和测试集，那么同一位病人的不同窗口可能同时出现在训练和测试中，模型就可能部分学习到“病人身份”或病人特有模式，而不是真正的 preictal 结构。

因此，patient-level split 能更严格地评估模型是否能够泛化到未见病人，这也更接近真实部署场景。

### 5.2 原始 split 的问题

项目最初参考代码中的 patient split 并非“泄漏”，但存在严重的类别分布错配问题。原始划分中：

- 训练集正样本比例约为 `4.78%`
- 验证集正样本比例约为 `11.64%`
- 测试集正样本比例约为 `11.49%`

这意味着：

- 模型训练时看到的是“正样本极少”的分布
- 模型在验证和测试时面对的是“正样本明显更多”的分布

这种 mismatch 会导致：

- 训练和验证目标不一致
- 阈值选择不稳定
- 验证结果被数据分布差异放大或扭曲

### 5.3 新的 balanced patient-level split

为了解决上述问题，本项目重建了 patient-level split，在不打破病人隔离约束的前提下，使 `train / val / test` 的 preictal ratio 尽可能接近整体数据集。

最终使用的划分为：

- Train patients:
  - `chb01, chb02, chb03, chb04, chb05, chb06, chb10, chb12, chb14, chb15, chb16, chb17, chb18, chb19, chb20, chb21, chb22, chb23`
- Val patients:
  - `chb08, chb09, chb13`
- Test patients:
  - `chb07, chb11, chb24`

对应序列统计如下：

| Split | #Sequences | #Preictal | Positive Ratio |
|---|---:|---:|---:|
| Train | 43,258 | 2,713 | 0.0627 |
| Val | 7,103 | 451 | 0.0635 |
| Test | 7,251 | 461 | 0.0636 |

这一重构是整个训练流程变得可信的关键前提，也是后续模型对比和结果解释成立的基础。

---

## 6. 模型设计与实现

### 6.1 为什么选择 CNN + LSTM

本项目最终保留的主模型为 `CNN + LSTM`。选择这一架构的原因在于：

- `1D CNN` 擅长从单个 30 秒 EEG 窗口中提取局部波形与频谱相关特征
- `LSTM` 擅长建模连续多个窗口之间的时间演化关系

换句话说：

- CNN 负责“看局部”
- LSTM 负责“看变化”

对于癫痫预测任务，仅知道某个时刻的局部 EEG 形态通常不够，模型还需要知道这些特征是否在一段时间内出现了持续、渐进或波动式变化。因此，CNN 与 LSTM 的组合比纯 CNN 更符合任务本身的时序属性。

### 6.2 模型结构

最终主模型可以概括为：

1. 输入 6 个连续 EEG 窗口
2. 对每个窗口分别用 `1D CNN encoder` 提取 embedding
3. 将 6 个窗口 embedding 组成序列送入 LSTM
4. 取时序输出的最终表示
5. 通过分类头输出一个 logit
6. 通过 sigmoid 映射为 `0-1` 概率

因此，模型最终输出的不是硬标签，而是：

- `P(y = 1)`，即当前样本属于 preictal 的概率

这也是本项目后续可以做 calibration 和 uncertainty estimation 的基础。

### 6.3 为什么输出概率而不是硬分类

在医疗风险预测任务中，单纯输出 “yes / no” 通常信息不足。概率输出具有以下优势：

- 可以表达风险强弱，而不是仅给出二元判断
- 可以在不同阈值下形成不同的 precision-recall trade-off
- 可以进行概率校准，使输出更接近真实风险频率
- 可以进一步做 uncertainty estimation，区分“高风险且高置信”和“高风险但低置信”

因此，概率输出是本项目从单纯分类器迈向风险评分系统的重要一步。

---

## 7. 训练策略与优化设计

### 7.1 类别不平衡处理

本项目没有采用激进的 synthetic balancing 或强制 50/50 过采样，而是保留真实类别分布，再通过 `pos_weight` 在 loss 中提高正类错误的惩罚。

当前最终主模型训练时：

- `Train pos_weight = 14.945`

使用这种方式的原因是：

- preictal 样本远少于 interictal 样本
- 如果不加权，模型会更容易偏向预测负类
- 直接做重采样会改变原始分布，不利于概率解释

因此，本项目采用的策略是：

- 保留真实数据分布
- 用 `BCEWithLogitsLoss(pos_weight=...)` 处理不平衡

### 7.2 优化器与训练控制

最终主模型使用的训练配置如下：

| 项目 | 设置 |
|---|---|
| Optimizer | AdamW |
| Learning rate | 1e-4 |
| Weight decay | 1e-4 |
| Dropout | 0.3 |
| Batch size | 4 |
| Max epochs | 12 |
| Early stopping patience | 6 |
| Gradient clipping | 1.0 |
| Scheduler | ReduceLROnPlateau |

此外，训练流程中还采用了：

- `early stopping`：防止模型在验证性能不再提升后继续过拟合
- `LR scheduling`：在性能停滞时减小学习率，使训练更稳定
- `memmap loading`：减少内存压力，使大规模窗口数据在 GPU 上可训练
- `W&B tracking`：记录训练历史和实验对比

### 7.3 正则化

训练阶段使用的主要正则化与约束包括：

- `dropout`
- `weight decay`
- `early stopping`
- `gradient clipping`

其中，dropout 最初加入是为了减少过拟合，并不是为了 UQ；后续 `MC Dropout` 是在这个已有机制基础上扩展出的不确定性估计方法。

---

## 8. 模型选择与实验对比

### 8.1 对比对象

为了验证模型设计是否合理，本项目比较了多个候选方案：

1. `1D CNN baseline`
2. `CNN + LSTM (seq10)`，更长的序列上下文
3. `Tuned CNN + LSTM (seq6, stride2)`，当前主模型
4. `Deep Ensemble`

### 8.2 最终主模型结果

最终保留的主模型为：

- `Tuned CNN + LSTM`
- `seq_len = 6`
- `seq_stride = 2`
- `dropout = 0.3`
- `lr = 1e-4`
- `pos_weight` with real class distribution

其结果如下：

#### Validation

| Metric | Value |
|---|---:|
| AUROC | 0.7040 |
| AUPRC | 0.1511 |
| F1 | 0.2668 |
| Precision | 0.2217 |
| Recall | 0.3348 |
| Threshold | 0.0528 |

#### Held-out Test

| Metric | Value |
|---|---:|
| AUROC | 0.7972 |
| AUPRC | 0.1892 |
| F1 | 0.1895 |
| Precision | 0.2408 |
| Recall | 0.1562 |
| Threshold | 0.0528 |

这些结果说明：

- 模型在 held-out patients 上具备较强的排序能力
- `AUPRC` 明显高于约 `0.0636` 的随机正类基线
- 最终模型具有可解释的风险区分能力

### 8.3 为什么不是最复杂模型最好

一个重要技术结论是：

> 最复杂的 pipeline 并不一定给出最好的最终结果。

虽然项目后续还实现了 `Deep Ensemble`，但它在 held-out test 上表现为：

| Metric | Value |
|---|---:|
| AUROC | 0.7873 |
| AUPRC | 0.1667 |
| F1 | 0.0203 |

这说明该方案在测试集上过于保守，几乎不报警，因此最终 trade-off 反而差于 tuned 单模型。由此可见，模型选择必须以 held-out generalization 为依据，而不是以架构复杂度为依据。

---

## 9. 概率校准（Calibration）

### 9.1 为什么需要 calibration

一个模型可以在排序上表现不错，但其输出的概率值本身未必数值可靠。举例来说：

- 模型输出 0.8 不一定真的表示“80% 风险”
- 模型输出 0.2 也不一定真的对应“20% 风险”

因此，本项目在训练完成后，对主模型进行了 calibration。

### 9.2 校准方法

本项目使用：

- 在验证集上拟合 calibration mapping
- 再将同一个校准器应用到测试集

最佳自动选择的方法为：

- `temperature scaling`

这说明我们做的是：

- **整体模型的全局 calibration**
- 而不是“按病人单独校准”

### 9.3 校准结果

主模型校准前后在测试集上的结果如下：

| Metric | Before | After |
|---|---:|---:|
| AUROC | 0.7972 | 0.7972 |
| AUPRC | 0.1892 | 0.1892 |
| F1 | 0.1895 | 0.1895 |
| Brier | 0.0602 | 0.0565 |
| ECE | 0.0497 | 0.0133 |

可以看到：

- `AUROC / AUPRC / F1` 基本保持不变
- `ECE` 显著下降
- `Brier` 也有所改善

这说明 calibration 主要改善的是：

- 概率的数值可靠性
- 风险分数的可解释性

而不是排序能力本身。

---

## 10. 不确定性估计（UQ）扩展

虽然我负责的核心部分是架构和训练，但模型输出概率之后，自然会延伸到 uncertainty estimation，因此这里简要总结相关结果。

### 10.1 MC Dropout

由于主模型本身已经包含 dropout，因此我们在不重写主模型的前提下，采用 `MC Dropout` 作为低成本 UQ baseline。

在 test 上，`MC Dropout` 的主结果为：

| Metric | Deterministic | MC Dropout |
|---|---:|---:|
| AUROC | 0.7972 | 0.7854 |
| AUPRC | 0.1892 | 0.1825 |
| F1 | 0.1895 | 0.2031 |

如果看 error detection，最佳 uncertainty score 为 `predictive_entropy`：

| Metric | Value |
|---|---:|
| Error-detection AUROC | 0.8616 |
| Error-detection AUPRC | 0.4842 |

这说明：

- 模型在做错时通常更不确定
- UQ 在“error awareness”上是成功的

### 10.2 Deep Ensemble

我们还测试了 `Deep Ensemble`，原本希望它能带来更强的 uncertainty signal，甚至支持三档决策：

- `Alert`
- `Review`
- `No Alert`

但实际结果显示：

- ensemble 主任务表现没有优于最佳单模型
- triage 中 `Review` 类没有稳定形成

因此，目前最稳妥的结论是：

- UQ 已经证明“模型知道自己什么时候不太可靠”
- 但稳定三分类预警还没有最终做成

---

## 11. 技术讨论与经验总结

通过本项目的代码实现和训练实验，可以得到以下几点经验：

### 11.1 数据划分比模型结构更关键

在 patient-level 医疗任务中，不合理的 split 会直接让训练与评估失真。修正 split 是本项目结果变得可信的前提。

### 11.2 真实分布训练比表面平衡更重要

在高度不平衡任务中，保留真实分布再通过 `pos_weight` 调整 loss，通常比强行采样成 50/50 更利于概率解释和实际部署。

### 11.3 时序上下文是必要的，但不宜盲目加长

与纯 `1D CNN` 相比，`CNN + LSTM` 更适合捕捉 preictal 的时间演化；但序列长度过长、样本重叠过高会带来额外方差和过拟合风险，因此最终 `seq_len = 6` 比 `seq_len = 10` 更合适。

### 11.4 复杂模型不一定带来更好的最终系统

`Deep Ensemble` 在理论上更强，但本项目中并未带来更好的 held-out trade-off，这再次说明实验选择应以真实泛化结果为依据，而不是以模型复杂度为依据。

---

## 12. 局限性与未来工作

尽管当前系统已经取得了较可靠的 held-out test 结果，但仍存在以下局限：

1. 目前仍是单次固定 patient split，结果可能存在 split-level variance
2. 训练病人数有限，patient-level 泛化难度较高
3. UQ 已能识别错误风险，但还不足以稳定支持三档预警部署
4. 当前主要还是窗口级判断，未来可以进一步往事件级 warning logic 过渡

后续可能的工作方向包括：

- 做多 seed 或 cross-validation，进一步评估稳定性
- 优化 event-level warning aggregation
- 引入更系统的 uncertainty-aware decision policy
- 增加更多独立病人数据，提高泛化能力

---

## 13. 结论

本项目构建了一条从原始 EEG 预处理、patient-level split、序列输入建模、深度学习训练、概率校准到不确定性扩展的完整技术管线。

在代码架构和训练部分，最重要的贡献包括：

- 重新建立更合理的 balanced patient-level split
- 构建基于序列输入的 `CNN + LSTM` 模型
- 使用真实类别分布 + `pos_weight` 的训练策略
- 结合 early stopping、scheduler、memmap 和 W&B 建立稳定训练流程
- 完成模型比较并基于 held-out evidence 选择最终模型
- 对最终概率输出完成 calibration，并进一步扩展至 UQ 分析

最终，`tuned and calibrated CNN + LSTM` 被确定为本项目当前阶段最可靠的主模型，因为它在 held-out test 上实现了最好的综合平衡：

- `Test AUROC = 0.7972`
- `Test AUPRC = 0.1892`
- `Test F1 = 0.1895`
- `Test ECE = 0.0133`（calibrated）

因此，从代码架构、训练流程和模型选择的角度看，本项目已经形成了一个结构清晰、实验规范、结果可信的癫痫发作预测系统原型。
