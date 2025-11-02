const express = require('express');
const axios = require('axios');
const router = express.Router();

const NodeCache = require('node-cache');
const cache = new NodeCache({ stdTTL: 3600 });

const fetchDataset = async (datasetId, cacheKey) => {
  if (cache.has(cacheKey)) {
    return cache.get(cacheKey);
  }

  try {
    const pollUrl = `https://api-open.data.gov.sg/v1/public/api/datasets/${datasetId}/poll-download`;
   
    const pollResponse = await axios.get(pollUrl, {
      timeout: 15000,
      headers: { 'User-Agent': 'ClearOutSG/1.0' }
    });

    const pollData = pollResponse.data;
   
    if (pollData.code !== 0) {
      throw new Error(pollData.errMsg || 'Failed to get download URL');
    }

    const dataUrl = pollData.data.url;
    const dataResponse = await axios.get(dataUrl, {
      timeout: 15000,
      headers: { 'User-Agent': 'ClearOutSG/1.0' }
    });

    const data = dataResponse.data;
    cache.set(cacheKey, data);
   
    return data;
  } catch (error) {
    throw new Error(`Failed to fetch data for ${cacheKey}: ${error.message}`);
  }
};

router.get('/recycling-bins', async (req, res) => {
  try {
    const data = await fetchDataset('d_4dde14826642f49eefff48b7832b90db', 'recyclingBins');
    res.json({
      success: true,
      data: data,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Failed to fetch recycling bins data'
    });
  }
});

router.get('/ewaste-bins', async (req, res) => {
  try {
    const data = await fetchDataset('d_db40d004afeb5a7f0f555fdcc34934cc', 'ewasteBins');
    res.json({
      success: true,
      data: data,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Failed to fetch e-waste bins data'
    });
  }
});

router.get('/community-sites', async (req, res) => {
  try {
    const data = await fetchDataset('d_1f35a697b1a83fc771fa528cf76bcea4', 'communitySites');
    res.json({
      success: true,
      data: data,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Failed to fetch community sites data'
    });
  }
});

router.get('/donation-channels', async (req, res) => {
  try {
    const data = await fetchDataset('d_7e1f0da76a744c85e3d3ecc76642dcb5', 'donationChannels');
    res.json({
      success: true,
      data: data,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Failed to fetch donation channels data'
    });
  }
});

router.get('/all', async (req, res) => {
  try {
    const [recycling, ewaste, community, donation] = await Promise.allSettled([
      fetchDataset('d_4dde14826642f49eefff48b7832b90db', 'recyclingBins').catch(error => null),
      fetchDataset('d_db40d004afeb5a7f0f555fdcc34934cc', 'ewasteBins').catch(error => null),
      fetchDataset('d_1f35a697b1a83fc771fa528cf76bcea4', 'communitySites').catch(error => null),
      fetchDataset('d_7e1f0da76a744c85e3d3ecc76642dcb5', 'donationChannels').catch(error => null)
    ]);

    const result = {
      recyclingBins: recycling.status === 'fulfilled' ? recycling.value : null,
      ewasteBins: ewaste.status === 'fulfilled' ? ewaste.value : null,
      communitySites: community.status === 'fulfilled' ? community.value : null,
      donationChannels: donation.status === 'fulfilled' ? donation.value : null
    };

    res.json({
      success: true,
      data: result,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Failed to fetch all map data'
    });
  }
});

router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Map routes are working!',
    timestamp: new Date().toISOString()
  });
});

router.delete('/cache', (req, res) => {
  cache.flushAll();
  res.json({
    success: true,
    message: 'Cache cleared successfully',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;