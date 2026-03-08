const { exec } = require('child_process');
const fs = require('fs');
require('process');
const axios = require('axios');
const schedule = require('node-schedule');
const Diffusion = require('../../Model/Diffusion');
const STATUS_DIFFUSION = require('../Status/diffusion');
const Job = require('../../Model/Job');
const path = require('path');

module.exports = DiffusionController = {

    // this methode return nothing as response but can be modified to publish event on a broker
    createDiffusion: async function (req, res) {

        let isAdmin = req.user.role === 'admin' ? true : false;
        let projection = null;

        if (isAdmin) {
            // get projection from middle[projection]
            projection = req.projection;

            axios.get(`${process.env.PROJECTION_SERVER}/film/${projection.id}`)
            .then(async response => {
                try {
                    // cron job
                    const job = new Job({
                        filmPath: response.data.link,
                        status: 'pending',
                        diffusionDate: projection.diffusionDate,
                        duration: projection.duration,
                        projectionID: projection.id
                    });
                    await job.save();
                    return res.status(200).json({ 'message': 'Video converting in backgound' });
                } catch (error) {
                    return res.status(500).json({ 'message': 'An error occured saving the job ' + error.message });
                }
            })
            .catch(err => {
                res.status(404).json({ 'message': err.response.data.message });
                console.log(err)
            });
            
        } else {
            // none admin
            return res.status(403).json({ 'message': `Cette action n'est pas authoriser(Role d'administration requis)` });
        }

    },

    // add user for an existing event(diffusion)
    addUserToDiffusion: async (req, res) => {

        const user = req.user;
        const user_id = user.id;
        const projection_id = req.params.projection_id;

        let ticket;

        // verifiy if the user pay ticket
        await axios.get(`${process.env.GATEWAY}/ticket/${projection_id}/${user_id}`).then(res => {
            ticket = res.data.ticket;
        }).catch((error) => console.log(error)
        );


        if (ticket != null && ticket.user_id === user_id) {
            let oldDiff = await Diffusion.findOne({ projectionID: projection_id });
            if (oldDiff != null) {
                oldDiff.users.push(ticket.user.email);
                await oldDiff.save();

                res.status(200).json({
                    'message': `User added successfuly`,
                    'diffusion_date': `${oldDiff.streamableAt}`,
                });
            } else {
                res.status(404).json({
                    'message': `Projection with id ${projection_id} don't existe`,
                });
            }
        }

        res.status(404).json({
            'message': 'subscription require'
        });
    },


    // join diffusion
    joinRoom: async (req, res) => {

        // const user = req.user;
        const diff_id = req.params.diffid;

        const theRoom = await Diffusion.findOne({
            projectionID: diff_id,
        });

        if (theRoom == null) {
            return res.status(404).json({
                'message': 'Cette diffusion n\'existe pas.'
            });
        }

        // if (theRoom.users.find(user.email) == null) {
        //     res.status(404).json({
        //         'message': `subscription_require`
        //     });
        // }

        if (theRoom.status != 'LIVE') {
           return res.status(301).json({
                'status': `${theRoom.status}`,
            });
        }


        const today = new Date().getTime();
        const dayToStartEvent = theRoom.streamableAt.getTime();

        const duration = theRoom.duration;
        const delay = (today - dayToStartEvent) / 1000;

        const segmentDuration = 7;
        const totalNumberOfSegment = duration / segmentDuration;
        const actualSegmentNumber = Math.floor(delay / segmentDuration);

        // segments
        const segments = []
        for (let i = actualSegmentNumber; i < totalNumberOfSegment; ++i) {
            segments.push(`${process.env.SERVER}/upload/events/room/${diff_id}/segment${i.toString().padStart(5, '0')}.ts`)
        }

        const userStreamData = `#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-TARGETDURATION:${duration}\n#EXT-X-MEDIA-SEQUENCE:${actualSegmentNumber}\n${segments.map(seg =>
            `#EXTINF:${segmentDuration},\n${seg}`
        ).join('\n')}\n#EXT-X-ENDLIST`;

        // create user streamable m3u8 file corresponding
        const user_file = `upload/events/room/${theRoom.projectionID}`;
        const user_data = user_file+'/1.m3u8';
       
                fs.writeFile(user_data,userStreamData,(err)=>{
                    if(err){
                        console.log(err);
                    }
                });
                
        res.set('Content-Type', 'application/x-mpegURL');
       return res.status(200).json({
            'message': `${STATUS_DIFFUSION.LIVE}`,
            'data': `${user_data}`,
            'status':'LIVE',
        });

    },
    jobTest: (req, res) => {

        return res.status(200).json({
            "greeting": "greeting"
        });
    },
    liveCount: async function(req, res){
        return res.status(200).json({
            'total': await Diffusion.countDocuments({status:'LIVE'})
        });
  },
}

