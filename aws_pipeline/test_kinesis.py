import boto3, json

kinesis = boto3.client("kinesis", region_name="ap-south-1")

kinesis.put_record(
    StreamName="mevguard-tx-stream",
    Data=json.dumps({"amount_usd": 8000000}),
    PartitionKey="final"
)
print("Data sent to Kinesis")