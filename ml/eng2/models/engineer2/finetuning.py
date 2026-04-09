import pandas as pd
import numpy as np
import torch

from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, precision_recall_fscore_support

from transformers import (
    AutoTokenizer,
    AutoModelForSequenceClassification,
    TrainingArguments,
    Trainer
)
from transformers.utils.notebook import NotebookProgressCallback

from datasets import Dataset


# ================================
# 1. Load dataset
# ================================

DATA_PATH = "/kaggle/input/datasets/mokshlath/dataset/dataset.csv"   # change path if needed

df = pd.read_csv(DATA_PATH)

print("Dataset shape:", df.shape)


# ================================
# 2. Prepare text
# ================================

df["snippet"] = df["snippet"].fillna("")

df["text"] = df["headline"] + " " + df["snippet"]


# ================================
# 3. Encode labels
# ================================

label_map = {
    "negative": 0,
    "neutral": 1,
    "positive": 2
}

df["label"] = df["sentiment_label"].map(label_map)

df = df.dropna(subset=["label"])

df["label"] = df["label"].astype(int)

print("\nLabel distribution:")
print(df["label"].value_counts())


# ================================
# 4. Train validation split
# ================================

train_df, val_df = train_test_split(
    df,
    test_size=0.1,
    stratify=df["label"],
    random_state=42
)

print("\nTrain size:", len(train_df))
print("Validation size:", len(val_df))


# ================================
# 5. Tokenizer
# ================================

tokenizer = AutoTokenizer.from_pretrained("ProsusAI/finbert")


def tokenize_function(examples):

    return tokenizer(
        examples["text"],
        padding="max_length",
        truncation=True,
        max_length=128
    )


# ================================
# 6. Convert to HF dataset
# ================================

train_dataset = Dataset.from_pandas(train_df[["text", "label"]])

val_dataset = Dataset.from_pandas(val_df[["text", "label"]])

train_dataset = train_dataset.map(tokenize_function, batched=True)

val_dataset = val_dataset.map(tokenize_function, batched=True)


train_dataset.set_format(
    type="torch",
    columns=["input_ids", "attention_mask", "label"]
)

val_dataset.set_format(
    type="torch",
    columns=["input_ids", "attention_mask", "label"]
)


# ================================
# 7. Load model
# ================================

model = AutoModelForSequenceClassification.from_pretrained(
    "ProsusAI/finbert",
    num_labels=3
)

# add regularization
model.config.hidden_dropout_prob = 0.3
model.config.attention_probs_dropout_prob = 0.3


# ================================
# 8. Metrics
# ================================

def compute_metrics(eval_pred):

    logits, labels = eval_pred

    predictions = np.argmax(logits, axis=1)

    precision, recall, f1, _ = precision_recall_fscore_support(
        labels,
        predictions,
        average="weighted"
    )

    acc = accuracy_score(labels, predictions)

    return {
        "accuracy": acc,
        "f1": f1,
        "precision": precision,
        "recall": recall
    }


# ================================
# 9. Training arguments
# ================================

training_args = TrainingArguments(
    output_dir="./results",
    learning_rate=1e-5,
    per_device_train_batch_size=16,
    per_device_eval_batch_size=16,
    num_train_epochs=3,
    weight_decay=0.05,

    eval_strategy="epoch",
    save_strategy="epoch",

    load_best_model_at_end=False,   # ✅ disable for stability

    logging_dir="./logs",
    do_train=True
)


# ================================
# 10. Trainer
# ================================

trainer = Trainer(

    model=model,

    args=training_args,

    train_dataset=train_dataset,

    eval_dataset=val_dataset,

    compute_metrics=compute_metrics
)


# ================================
# 11. Train
# ================================

trainer.train()


# ================================
# 12. Evaluate
# ================================

trainer.remove_callback(NotebookProgressCallback)

results = trainer.evaluate()

print("\nFinal Results:")
print(results)


# ================================
# 13. Save model
# ================================

trainer.save_model("./finbert_model")

tokenizer.save_pretrained("./finbert_model")

print("\nModel saved to ./finbert_model")