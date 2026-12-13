import dns.exception
import dns.name
import dns.rdataclass
import dns.rdatatype
import dns.tokenizer
import dns.zone
import dns.zonefile


class ImportSink:
    """Collect raw records before dnspython can merge or discard them."""

    def __init__(self, domain):
        self.origin = dns.name.from_text(domain + ".")
        self.manager = dns.zone.Zone(dns.name.root, relativize=False)
        self.records = {}

    def check_put_rdataset(self, _check):
        # The collector validates conflicts before persistence instead.
        pass

    def _set_origin(self, origin):
        if not origin.is_subdomain(self.origin):
            raise dns.exception.SyntaxError("$ORIGIN must belong to this hosted zone")

    def add(self, name, ttl, value):
        if not name.is_subdomain(self.origin):
            raise dns.exception.SyntaxError("Record name must belong to this hosted zone")
        kind = dns.rdatatype.to_text(value.rdtype)
        key = (name.to_text().lower(), kind)
        text = value.to_text()
        if key not in self.records:
            if len(self.records) >= 502:
                raise dns.exception.SyntaxError("Import supports up to 500 custom record sets")
            self.records[key] = (ttl, [])
        old_ttl, values = self.records[key]
        if old_ttl != ttl:
            raise dns.exception.SyntaxError("Values in one record set must use the same TTL")
        if text not in values:
            if kind == "CNAME" and values:
                raise dns.exception.SyntaxError("CNAME requires exactly one target")
            if len(values) >= 100:
                raise dns.exception.SyntaxError("Record sets support at most 100 values")
            values.append(text)


def parse_bind(text, domain):
    sink = ImportSink(domain)
    tokenizer = dns.tokenizer.Tokenizer("$ORIGIN " + domain + ".\n" + text)
    reader = dns.zonefile.Reader(tokenizer, dns.rdataclass.IN, sink,
                                 allow_include=False, allow_directives=["$ORIGIN", "$TTL"])
    reader.read()
    return [(name, kind, ttl, values) for (name, kind), (ttl, values) in sink.records.items()]
