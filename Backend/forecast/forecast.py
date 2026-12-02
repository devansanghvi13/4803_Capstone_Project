from pathlib import Path
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import os

excel_path = Path(__file__).resolve().with_name("mock_data.xlsx")

df = pd.read_excel(excel_path)

item = "Ethiopia Rg"
counter = 0


# get the column names
column_names = []
for name in df.columns:
    column_names.append(name)

print(column_names)

data = []
for index, row in df.iterrows():
    if row["product_detail"] == item and row["store_location"] == "Lower Manhattan":
        data.append(row)

item_dataframe = pd.DataFrame(data, columns=column_names)

daily_qty = (
    item_dataframe
    .assign(transaction_date=pd.to_datetime(item_dataframe["transaction_date"]).dt.normalize())
    .groupby("transaction_date")["transaction_qty"]
    .sum()
    .sort_index()
)

print(daily_qty.head())
print()

plt.plot(daily_qty.index, daily_qty.values)
plt.xlabel("Date")
plt.ylabel("Units sold")
plt.gcf().autofmt_xdate()
plt.show()

# print(daily_qty.index.to_list())

