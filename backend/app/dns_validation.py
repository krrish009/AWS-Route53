import re

import dns.exception
import dns.name
import dns.rdata

RECORD_TYPES = ("A", "AAAA", "CNAME", "TXT", "MX", "NS", "PTR", "SRV", "CAA")
OWNER_LABEL = re.compile(r"[a-z0-9_](?:[a-z0-9_-]{0,61}[a-z0-9_])?")


def normalize_record_name(value: str, domain: str) -> str:
    raw = value.strip()
    if raw in ("", "@"):
        return domain
    absolute = raw.endswith(".")
    raw = raw.removesuffix(".")
    try:
        name = raw.encode("idna").decode("ascii").lower()
    except UnicodeError as exc:
        raise ValueError("Invalid record name") from exc
    if not absolute and name != domain and not name.endswith("." + domain):
        name += "." + domain
    labels = name.split(".")
    if len(name) > 253 or not all(
        (i == 0 and label == "*") or OWNER_LABEL.fullmatch(label)
        for i, label in enumerate(labels)
    ):
        raise ValueError("Invalid record name")
    if name != domain and not name.endswith("." + domain):
        raise ValueError("Record name must belong to this hosted zone")
    return name


def normalize_values(record_type: str, values: list[str]) -> list[str]:
    if record_type not in RECORD_TYPES:
        raise ValueError("Unsupported record type")
    if record_type == "CNAME" and len(values) != 1:
        raise ValueError("CNAME requires exactly one target")
    normalized = []
    for value in values:
        value = value.strip()
        if not value or "\n" in value or "\r" in value:
            raise ValueError("Enter one non-empty DNS value per line")
        # TXT values use DNS presentation syntax. Accept simple unquoted text too.
        if record_type == "TXT" and not value.startswith('"'):
            value = '"' + value.replace("\\", "\\\\").replace('"', '\\"') + '"'
        try:
            rdata = dns.rdata.from_text(
                "IN", record_type, value, origin=dns.name.root, relativize=False
            )
            if record_type == "CAA" and not re.fullmatch(rb"[a-zA-Z0-9]+", rdata.tag):
                raise ValueError("Invalid CAA property tag")
            canonical = rdata.to_text()
        except (dns.exception.DNSException, ValueError, UnicodeError, OverflowError) as exc:
            raise ValueError(f"Invalid {record_type} value: {value}") from exc
        if canonical in normalized:
            raise ValueError("Duplicate values in record set")
        normalized.append(canonical)
    return normalized
