import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Alert from '../components/Alert';
import ItemForm from '../components/ItemForm';
import { createItem, getErrorMessage, getItem, updateItem } from '../services/itemsApi';
import { itemToForm } from '../utils/itemForm';

const AddItem = () => {
  const navigate = useNavigate();

  const handleSave = async (item) => {
    const saved = await createItem(item);
    navigate('/', { state: { notice: `${saved.name} was added.` } });
  };

  return (
    <>
      <h1 className="mb-5 text-2xl font-semibold">Add item</h1>
      <ItemForm submitLabel="Add item" onSave={handleSave} />
    </>
  );
};

const EditItem = ({ id }) => {
  const navigate = useNavigate();
  const [item, setItem] = useState(null);
  const [error, setError] = useState(null);

  // The item is loaded from the server, so the page also works after a refresh or from a bookmark
  useEffect(() => {
    const controller = new AbortController();
    getItem(id, controller.signal)
      .then(setItem)
      .catch((err) => {
        if (!controller.signal.aborted) setError(getErrorMessage(err, 'The item could not be loaded.'));
      });
    return () => controller.abort();
  }, [id]);

  const handleSave = async (changes) => {
    const saved = await updateItem(id, changes);
    navigate('/', { state: { notice: `${saved.name} was updated.` } });
  };

  return (
    <>
      <h1 className="mb-5 text-2xl font-semibold">Edit item</h1>
      {error && (
        <Alert message={error}>
          <Link to="/" className="btn">
            Back to the items
          </Link>
        </Alert>
      )}
      {!item && !error && <p role="status">Loading item...</p>}
      {item && <ItemForm initialForm={itemToForm(item)} submitLabel="Save changes" onSave={handleSave} />}
    </>
  );
};

/** /items/new has no id and adds; /items/:id/edit edits. The key gives every item a fresh form. */
const ItemFormPage = () => {
  const { id } = useParams();
  return id ? <EditItem key={id} id={id} /> : <AddItem />;
};

export default ItemFormPage;
