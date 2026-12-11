From python:3.9-slim 
workdir /app
COPY ./app
Run pip install/-r requirments.txt\.
Cmd \[python,main.py\]\
