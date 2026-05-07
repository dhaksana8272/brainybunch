import pickle
import os
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score
from backend.app.data.cost_dataset import get_dataframe

def train_and_save():
    df = get_dataframe()

    # Encode item names to numbers
    le = LabelEncoder()
    df["item_encoded"] = le.fit_transform(df["item"])

    # Features and label
    X = df[["item_encoded", "amount"]]
    y = df["label"]

    # Split
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    # Train Random Forest
    model = RandomForestClassifier(n_estimators=100, random_state=42)
    model.fit(X_train, y_train)

    # Accuracy
    y_pred = model.predict(X_test)
    acc = accuracy_score(y_test, y_pred)
    print(f"Model Accuracy: {acc * 100:.2f}%")

    # Save model and encoder
    os.makedirs("backend/app/models", exist_ok=True)
    with open("backend/app/models/cost_model.pkl", "wb") as f:
        pickle.dump(model, f)
    with open("backend/app/models/cost_encoder.pkl", "wb") as f:
        pickle.dump(le, f)

    print("Model saved successfully!")

if __name__ == "__main__":
    train_and_save()