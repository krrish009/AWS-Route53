import os
from tempfile import TemporaryDirectory

# Configure a disposable application database before any test imports app.main.
# Individual resource fixtures still override the session dependency.
_test_directory = TemporaryDirectory(prefix="route53-tests-")
os.environ["DATABASE_PATH"] = os.path.join(_test_directory.name, "health.db")
