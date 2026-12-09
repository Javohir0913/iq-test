import json

import pytest

from quiz import certificate as cert
from quiz.models import CertificateTemplate


@pytest.mark.django_db
def test_default_layout_renders():
    pdf = cert.render_certificate(cert.sample_result("uz"), "uz", layout=cert.default_layout())
    assert pdf.startswith(b"%PDF")


def test_normalize_drops_bad_values_and_keeps_builtins():
    layout = cert.normalize_layout(
        {
            "accent": "red",
            "elements": [
                {"id": "title", "type": "title", "x": "abc", "y": 99999, "visible": True},
                {"id": "evil", "type": "__class__", "x": 1, "y": 1},
                {"id": "t1", "type": "text", "x": 10, "y": 20, "text": {"uz": "Salom {name}"}, "size": 500},
                {"id": "img", "type": "image", "src": "javascript:alert(1)"},
            ],
        }
    )
    ids = [e["id"] for e in layout["elements"]]
    assert layout["accent"] == "#E4572E"
    assert "evil" not in ids and "img" not in ids
    title = next(e for e in layout["elements"] if e["id"] == "title")
    assert title["x"] == 84 and title["y"] <= round(cert.PAGE_H, 1)
    text = next(e for e in layout["elements"] if e["id"] == "t1")
    assert text["size"] == 80
    # maketda bo‘lmagan standart elementlar yashirin holda qo‘shiladi
    assert set(cert.BUILTIN) <= set(ids)


@pytest.mark.django_db
def test_hidden_elements_and_custom_text_render():
    layout = cert.default_layout()
    for el in layout["elements"]:
        if el["type"] in ("qr", "decor_stars"):
            el["visible"] = False
    layout["elements"].append(
        {"id": "t1", "type": "text", "x": 84, "y": 450, "visible": True, "text": {"uz": "Direktor: {name} {unknown}"}, "size": 12}
    )
    pdf = cert.render_certificate(cert.sample_result("ru"), "ru", layout=layout)
    assert pdf.startswith(b"%PDF")


@pytest.mark.django_db
def test_admin_editor_save_and_preview(admin_client):
    r = admin_client.get("/admin/quiz/certificatetemplate/editor/")
    assert r.status_code == 200
    layout = cert.default_layout()
    layout["elements"][0]["x"] = 120
    r = admin_client.post(
        "/admin/quiz/certificatetemplate/save/", data=json.dumps({"layout": layout}), content_type="application/json"
    )
    assert r.status_code == 200
    assert CertificateTemplate.load().layout["elements"][0]["x"] == 120
    assert cert.current_layout()["elements"][0]["x"] == 120
    r = admin_client.post("/admin/quiz/certificatetemplate/preview/", {"layout": json.dumps(layout), "lang": "en"})
    assert r.status_code == 200 and r.content.startswith(b"%PDF")


@pytest.mark.django_db
def test_editor_requires_staff(client):
    r = client.get("/admin/quiz/certificatetemplate/editor/")
    assert r.status_code == 302
