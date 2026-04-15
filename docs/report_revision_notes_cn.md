# Report Revision Notes

这份说明用于对照 `Methodology / Experiments / Results` 三部分的修改理由，方便和原稿作者同步。整体原则是：

- 不大改原有结构
- 尽量保留原文表达
- 主要修正和代码实现不一致、口径过强、或容易被老师追问的地方

---

## 1. Methodology 部分改了什么

### 1.1 Methodology 开头

**原稿问题**

- 把 `CNN+LSTM + calibration + uncertainty estimation` 写得像是一条已经完全统一的主系统流程。

**我改了什么**

- 改成：
  - `CNN+LSTM` 是核心主模型
  - `calibration` 是主模型后的 post-hoc 概率校准
  - `uncertainty estimation` 是后续 exploratory extension

**为什么改**

- 这更符合代码逻辑。
- 实际实现里：
  - calibration 在 [calibrate_predictions.py](/E:/CHB-MIT/calibrate_predictions.py)
  - MC Dropout 在 [uq_mcdropout.py](/E:/CHB-MIT/uq_mcdropout.py)
- 它们不是一条已经完全串联的最终部署链路。

### 1.2 Data Preprocessing and Annotation

**原稿问题**

- 只写了 30 秒窗口级预处理，没有写清楚最终模型不是吃单窗口，而是吃序列。

**我改了什么**

- 补了一句：
  - 最终模型把连续 `6` 个 30 秒窗口组成一个输入序列
  - 相当于大约 `3` 分钟上下文

**为什么改**

- 这是主模型成立的关键。
- 实际代码在 [CHBMITSequenceDataset](/E:/CHB-MIT/train_cnn_lstm.py#L53) 里，最终配置是：
  - `seq_len = 6`
  - `seq_stride = 2`

### 1.3 Balanced Patient-level Data Split

**原稿问题**

- 把 split 重建的动机主要写成了 `prevent data leakage`
- 但真正最重要的问题其实是：原始 split 的正样本比例错配

**我改了什么**

- 改成两层意思：
  1. `patient-level split` 是为了避免病人特异性模式泄漏，保证泛化评估严格
  2. 重建 balanced split 是因为原始 split 有明显的 `train/val/test positive-ratio mismatch`

**为什么改**

- 更贴近真实代码和实验事实。
- 原始 split 的核心问题不是“新出现了泄漏”，而是：
  - train 正样本比例太低
  - val/test 明显更高
- 重建逻辑在 [make_balanced_split.py](/E:/CHB-MIT/make_balanced_split.py)

### 1.4 Network Architecture

**原稿问题**

- 架构描述大体对，但少了两个关键点：
  - 最终模型用的是 `L=6`
  - 最后应该明确写出概率输出 `p(y=1|x)=\sigma(s)`

**我改了什么**

- 明确写了：
  - `L=6` 个连续窗口
  - 约 `3` 分钟上下文
  - 最终分类头输出 `logit`
  - 再经 `sigmoid` 变成风险概率

**为什么改**

- 这和代码完全对应。
- 不然读者只知道有个 `LSTM`，不知道最终真正输入长度和概率输出形式。

### 1.5 Probability Calibration, Uncertainty Modeling and Triage

**原稿问题**

- 原稿容易让人理解成：
  - calibration 后再做 MC Dropout，再进入 triage
- 但代码里 calibration 和 MC Dropout 是分开的
- 而且 `clinical triage policy` 口径太重

**我改了什么**

- 把标题改成更稳妥的：
  - `Probability Calibration, Exploratory Uncertainty Modeling and Triage Policy`
- 正文里改成：
  - calibration 单独做概率校准
  - `Separately`，MC Dropout 单独做不确定性分析
  - triage 是 exploratory extension，不是最终 retained deployment policy

**为什么改**

- 实际实现里：
  - [uq_mcdropout.py](/E:/CHB-MIT/uq_mcdropout.py) 没有调用 calibration
- 而且 test 上 `Review` 类没有稳定成立，所以不能写成已经做成的临床三分类系统。

### 1.6 Loss Function

**原稿问题**

- 公式基本对，但没有写清楚：
  - `w_1` 来自训练集正负样本比例
  - 你们最终没有做 synthetic balancing

**我改了什么**

- 补充说明：
  - `w_1` 由训练集 `interictal / preictal` 比例计算
  - 使用 `BCEWithLogitsLoss`
  - 保留真实分布训练，而不是依赖 resampling

**为什么改**

- 更贴代码实现。
- 真实逻辑是：
  - 不做 synthetic balancing
  - 用 `pos_weight` 处理类别不平衡

### 1.7 Evaluation Metrics

**原稿问题**

- 整体正确，但有几点口径可以更贴代码：
  - `clinical` 太重
  - uncertainty 评估对象不是“高风险错误”，而是更一般的 `prediction errors`
  - 三种 uncertainty score 含义没分清

**我改了什么**

- 改成：
  - AUPRC 是核心 discrimination metric
  - 阈值型指标基于 validation threshold
  - calibration 关注 Brier 和 ECE
  - uncertainty-aware metrics 评估的是能否识别 prediction errors
  - triage 改成 exploratory uncertainty-aware decision analysis

**为什么改**

- 更符合 [uq_mcdropout.py](/E:/CHB-MIT/uq_mcdropout.py) 的真实评估逻辑。

---

## 2. Experiments 部分改了什么

### 2.1 Experimental Setup

**原稿问题**

- 用了脚本默认值，不是最终保留主模型的真实配置：
  - 原稿写 `lr=3e-4`
  - 原稿写 `dropout=0.2`
  - 原稿写 `Early Stopping patience=4`

**我改了什么**

- 改成最终主模型真实配置：
  - `lr = 1e-4`
  - `dropout = 0.3`
  - `patience = 6`
  - `epochs = 12`
  - `weight_decay = 1e-4`
  - `batch_size = 4`
- 保留 `ReduceLROnPlateau(patience=2)`，因为这点和代码一致

**为什么改**

- 这些都在 [metrics.json](/E:/CHB-MIT/runs/cnn_lstm_seq6_stride2_v1/metrics.json) 的 `args` 里有真实记录。
- 报告应该写最终实验，不应该写 parser 默认值。

### 2.2 Ablation and Comparative Study

**原稿问题**

- 结构没错，但有些句子过长
- calibration / MC Dropout / Deep Ensemble 的角色边界不够清晰
- `clinical triage policy` 口径还是太强

**我改了什么**

- 压缩成三组实验：
  1. temporal modeling：`1D CNN` vs 两个 `CNN+LSTM`
  2. calibration：前后比较
  3. UQ：`MC Dropout` vs `Deep Ensemble`
- 明确写了：
  - calibration：fit on validation, apply on test
  - MC Dropout：`20 stochastic forward passes`
  - Deep Ensemble：`3 independently trained models`
- 把 `clinical triage policy` 改成更稳妥的 `exploratory triage`

**为什么改**

- 更符合代码和结果，也更容易在报告里控制篇幅。

---

## 3. Results 部分改了什么

这里的修改遵循“最小改动”原则：尽量不改结构，不推翻原表格，只修正容易被老师质疑的表述。

### 3.1 Main Task 段落

**原稿问题**

- `proving that ... enhances generalization` 语气太强
- `optimal deterministic performance` 有点不严谨，因为 `MC Dropout` 的 test F1 实际上更高

**我改了什么**

- `proving` 改成 `suggesting`
- `optimal deterministic performance` 改成：
  - `best retained deterministic main-model performance`

**为什么改**

- 这样更符合学术写作口径，也不会被老师抓“你证明了什么”。

### 3.2 Main comparison table

**原稿问题**

- `1D CNN baselin` 拼错
- `+ MC Dropout` 容易被读成“校准后再加 MC Dropout”

**我改了什么**

- `baselin` -> `baseline`
- `+ MC Dropout` -> `Tuned CNN+LSTM + MC Dropout`

**为什么改**

- 只是为了避免误解，不改数字，不改表结构。

### 3.3 Uncertainty Modeling 段落

**原稿问题**

- 方向对，但最后一句 `overly conservative classification` 稍微有点口语化

**我改了什么**

- 改成：
  - `a more conservative classification behavior`
- 同时保留：
  - `Predictive Entropy` 最好
  - `0.165 vs 0.066` 这组关键证据

**为什么改**

- 更像正式报告语言。

### 3.4 Triage System 段落和表题

**原稿问题**

- `clinical deployment challenges` 和 `clinical triage policy` 口径略重
- 目前更准确的是 exploratory analysis

**我改了什么**

- `clinical deployment challenges` -> `practical deployment challenges`
- 表题改成：
  - `Held-out test performance of the exploratory three-way triage policy.`

**为什么改**

- 你们目前 `Review` 类并没有稳定成立
- 所以应该保守一点，不要写成已经完成的临床决策系统

---

## 4. 可以直接发给原稿作者的一句话总结

这次修改没有重写原稿，主要做的是：

1. **和代码实现对齐**
2. **把 calibration、UQ、triage 的关系写清楚**
3. **把默认超参数改成最终真实配置**
4. **把几处容易被老师质疑的口径改得更稳妥**

如果后面还需要统一全文风格，可以再做一轮轻量语言润色，但现在这版已经更适合提交和答辩使用。
