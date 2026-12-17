// A visit starting with Phase Form needs both file readers immediately.
// Keep them in this worker's first response. The ordinary Iris worker
// can still pull them lazily if the visitor changes sculptures.
import './phaseWorker'
