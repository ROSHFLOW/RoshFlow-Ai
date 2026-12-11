From python:3.9-slim 
workdir /app
COPY . .
RUN pip install -r requirements.txt
Cmd \[python,main.py\]\
