import { ApiError } from "../utils/ApiError.js";
const publicFilter = req => req.user?.role === "admin" ? {} : {
  status: "published"
};
export const list = (Model, fields = ["category", "status"]) => async (req, res) => {
  const {
    page = 1,
    limit = 12,
    search,
    sort = "-createdAt"
  } = req.query;
  const filter = publicFilter(req);
  fields.forEach(field => {
    if (req.query[field]) filter[field] = req.query[field];
  });
  if (search) filter.$or = ["title", "name", "description", "tags"].map(field => ({
    [field]: {
      $regex: search,
      $options: "i"
    }
  }));
  const safeSort = String(sort).replace(/,/g, " ");
  const [items, total] = await Promise.all([Model.find(filter).sort(safeSort).skip((page - 1) * limit).limit(Math.min(+limit, 500)), Model.countDocuments(filter)]);
  res.json({
    success: true,
    data: items,
    meta: {
      page: +page,
      limit: +limit,
      total,
      pages: Math.ceil(total / limit)
    }
  });
};
export const getOne = Model => async (req, res) => {
  const item = await Model.findById(req.params.id);
  if (!item) throw new ApiError(404, "Resource not found");
  if (item.status === "draft" && req.user?.role !== "admin") throw new ApiError(404, "Resource not found");
  res.json({
    success: true,
    data: item
  });
};
export const create = Model => async (req, res) => {
  const payload = {
    ...req.body
  };
  if (Model.schema.path("source") && !payload.source) payload.source = "admin";
  const item = await Model.create(payload);
  res.status(201).json({
    success: true,
    data: item
  });
};
export const update = Model => async (req, res) => {
  const item = await Model.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });
  if (!item) throw new ApiError(404, "Resource not found");
  res.json({
    success: true,
    data: item
  });
};
export const remove = Model => async (req, res) => {
  const item = await Model.findByIdAndDelete(req.params.id);
  if (!item) throw new ApiError(404, "Resource not found");
  res.status(204).send();
};
