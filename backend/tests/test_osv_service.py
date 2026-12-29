import asyncio

from app.services import osv_service


def test_check_vulnerability_preserves_all_affected_ranges(monkeypatch):
    async def fake_query_osv(payload, client):
        return {
            "vulns": [
                {
                    "id": "GHSA-test-1234",
                    "affected": [
                        {
                            "package": {"name": "sample-package", "ecosystem": "npm"},
                            "ranges": [
                                {
                                    "events": [
                                        {"introduced": "1.0.0"},
                                        {"fixed": "1.4.2"},
                                        {"introduced": "2.0.0"},
                                        {"last_affected": "2.1.7"},
                                    ]
                                },
                                {
                                    "events": [
                                        {"introduced": "3.0.0"},
                                        {"limit": "3.2.0"},
                                    ]
                                },
                            ],
                        }
                    ],
                }
            ]
        }

    monkeypatch.setattr(osv_service, "query_osv", fake_query_osv)
    result = asyncio.run(
        osv_service.check_vulnerability(
            package_name="sample-package",
            ecosystem="npm",
            version="1.2.0",
            client=None,
        )
    )

    assert result["vulnerable"] is True
    assert result["vulnerabilities"][0]["affected_versions"] == [
        {"introduced_version": "1.0.0", "fixed_version": "1.4.2"},
        {
            "introduced_version": "2.0.0",
            "fixed_version": None,
            "last_affected_version": "2.1.7",
        },
        {
            "introduced_version": "3.0.0",
            "fixed_version": None,
            "limit_version": "3.2.0",
        },
    ]
