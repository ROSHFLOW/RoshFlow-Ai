From python:3.9-slim 
workdir /app
COPY . .
Run pip install/-r requirments.txt\.
Cmd \[python,main.py\]\
