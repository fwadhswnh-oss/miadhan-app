"""MIT. Regenerate Miethan's local, quantized semantic retrieval model.
Run `python scripts/train_maani.py` with numpy and scikit-learn available.
The texts are only used as inputs and retain their respective source licenses.
The Arabic query stemmer in lib/maani.ts mirrors the one below.
"""
import gzip
import json
import re
from pathlib import Path

import numpy as np
from sklearn.decomposition import TruncatedSVD
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.preprocessing import normalize

ROOT = Path(__file__).resolve().parents[1] / 'assets' / 'library'
DIM = 112
DIACRITICS = re.compile(r'[\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed\u200b-\u200f]')
LETTERS = str.maketrans('أإآٱىؤئة', 'اااايويه')


def words(text):
    return re.findall('[ء-يa-z]{2,}', DIACRITICS.sub('', text.lower()).translate(LETTERS))


def stem(word):
    if len(word) > 4 and word.startswith(('وال', 'بال', 'كال', 'فال')):
        word = word[3:]
    elif len(word) > 3 and word.startswith(('ال', 'لل')):
        word = word[2:]
    if len(word) > 5 and word.endswith(('ها', 'ون', 'ات', 'ين', 'هم', 'كم', 'نا')):
        word = word[:-2]
    if len(word) > 4 and word.endswith('ه'):
        word = word[:-1]
    return word


STOP = set(map(stem, words('''are for about i will you of but that them had or from be was and have not he on they there their it is a this the to or if who with then in said we him allah those god what has as by when
قال عن في كان يا اذا هذا من ان لا هو الى الا الذي ما هي له فيهم بعد شيء عنه اني ابي اياك انا النبي رسول صلي عليه وسلم رضي الله انه فما هذه انهم التي هؤلاء به هل لم بين ممن بما علي قد الي فقال هذا حين ذلك سئل وسلم يا خير عند كما فكان ثم انه كان ربه وانا إنهم ابي أبي بن ابن واذا الا لنا قبل لكل دون او ايضا على هذا وله مما به وفي كان لها هو بان مع كل فيه وما بكل لمن فان كان اما فقال كما عن لا ولن لنا قول لان ولقد يقول ففي لها هذه من عند لكن اهل انه ولما يكون لو فان بل صلى بها ولهم ليس وبه كنت انها انتم عبد وهو فلا عندما''')))


def documents():
    with gzip.open(ROOT / 'quran.db') as f:
        quran = json.load(f)
    for s, chapter in enumerate(quran, 1):
        for i, verse in enumerate(chapter, 1):
            yield f'q{s}:{i}', verse[7], verse[3] + ' ' + verse[1]
    for section in json.loads((ROOT / 'duas.json').read_text(encoding='utf8')):
        for i, item in enumerate(section['items']):
            yield f"d{section['id']}:{i}", section['title']+' '+item['text'], item['ref']
    with gzip.open(ROOT / 'hadeethenc.db') as f:
        rows = json.load(f)['rows']
    for entry in rows:
        yield 'e'+entry[0], entry[1]+' '+entry[2], entry[3]


def train():
    ids, texts = [], []
    for key, text, context in documents():
        ids.append(key)
        stems = map(stem, words(text+' '+text+' '+context))
        texts.append(' '.join(s for s in stems if len(s)>1 and s not in STOP))
    vectorizer = TfidfVectorizer(dtype=np.float32, min_df=2, max_features=22700,
                                 sublinear_tf=True, token_pattern='[^ ]+')
    matrix = vectorizer.fit_transform(texts)
    model = TruncatedSVD(DIM, n_iter=6, random_state=66)
    docs = normalize(model.fit_transform(matrix))
    terms = normalize(model.components_.T)
    postings = matrix.tocsc()
    vocabulary = []
    for i, name in enumerate(vectorizer.get_feature_names_out()):
        start, end = postings.indptr[i:i+2]
        # Ten low bits store the individual document weight.
        hits = [int(idx)*1024+round(float(v)*1023) for idx, v in zip(
            postings.indices[start:end], postings.data[start:end])]
        vocabulary.append([name, round(float(vectorizer.idf_[i]), 2), hits])
    info = {'dim':DIM, 'ids':ids, 'terms':vocabulary}
    meta = json.dumps(info, ensure_ascii=False, separators=(',', ':')).encode()
    vectors = np.int8(np.clip(np.rint(np.vstack([docs, terms])*146), -127, 127))
    payload = len(meta).to_bytes(4, 'little')+meta+vectors.tobytes()
    (ROOT / 'maani.db').write_bytes(gzip.compress(payload, compresslevel=6, mtime=0))
    print(f'{len(ids)} documents | {len(vocabulary)} tokens | {DIM} dimensions')


if __name__ == '__main__':
    train()
