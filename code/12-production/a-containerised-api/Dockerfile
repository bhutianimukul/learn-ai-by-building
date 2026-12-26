FROM python:3.14-slim
WORKDIR /srv

# The list of packages changes rarely, the code changes daily. So the list goes first.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app ./app

# Not root. No key anywhere in this file: it arrives when the container starts.
USER 1000
EXPOSE 8000

# The [ ] form: uvicorn itself receives SIGTERM.
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--timeout-lame-duck", "5", "--timeout-graceful-shutdown", "30"]
