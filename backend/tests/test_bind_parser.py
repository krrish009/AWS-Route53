import dns.exception
import pytest
from app.bind_parser import parse_bind


def test_valid():
    rows = parse_bind('$TTL 300\nwww IN A 192.0.2.10\nwww IN A 192.0.2.11\n@ IN TXT "demo"\n@ IN SOA ns.example.net. hostmaster.example.net. 1 7200 900 1209600 86400\n', 'example.com')
    assert ('www.example.com.', 'A', 300, ['192.0.2.10', '192.0.2.11']) in rows
    assert len(rows) == 3


@pytest.mark.parametrize('text', ['$TTL 300\nother.net. IN A 192.0.2.1', '$TTL 300\nwww IN CNAME first.example.net.\nwww IN CNAME second.example.net.', '$TTL 300\nwww 60 IN A 192.0.2.1\nwww 120 IN A 192.0.2.2', '$GENERATE 1-100 x$ IN A 192.0.2.1', '$INCLUDE /etc/passwd', '$ORIGIN other.net.\n$TTL 300\nwww IN A 192.0.2.1'])
def test_invalid(text):
    with pytest.raises(dns.exception.DNSException):
        parse_bind(text, 'example.com')
